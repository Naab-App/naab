import { AppError, ERROR_CODES } from "../errors";
import {
  buildClinicSubscriptionInfo,
  getAiTokenAllowanceForPlan,
} from "../subscriptions";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { PROVIDER_COST_PER_MILLION_USD, getActiveProviderId } from "./index";

export interface BillingPeriod {
  start: number;
  end: number;
}

const DEFAULT_PERIOD_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface QuotaSnapshot {
  planAllowance: number;
  topUpAvailable: number;
  used: number;
  remaining: number;
  periodStart: number;
  periodEnd: number;
}

export async function getCurrentBillingPeriod(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  now: number,
): Promise<BillingPeriod> {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const subscription = await ctx.db
    .query("clinicSubscriptions")
    .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
    .unique();

  if (subscription?.periodEndsAt) {
    // Naab subscriptions store only periodEndsAt; derive start by going back
    // exactly DEFAULT_PERIOD_DAYS to give us a stable monthly window.
    const start =
      subscription.periodEndsAt - DEFAULT_PERIOD_DAYS * MS_PER_DAY;
    return { start, end: subscription.periodEndsAt };
  }

  // Fall back to a rolling 30-day window anchored to clinic creation.
  const anchor = clinic._creationTime ?? now;
  const elapsed = now - anchor;
  const periodIndex = Math.max(0, Math.floor(elapsed / (DEFAULT_PERIOD_DAYS * MS_PER_DAY)));
  const start = anchor + periodIndex * DEFAULT_PERIOD_DAYS * MS_PER_DAY;
  return { start, end: start + DEFAULT_PERIOD_DAYS * MS_PER_DAY };
}

export async function findUsageRow(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  period: BillingPeriod,
): Promise<Doc<"aiTokenUsage"> | null> {
  return await ctx.db
    .query("aiTokenUsage")
    .withIndex("by_clinic_and_period", (q) =>
      q.eq("clinicId", clinicId).eq("periodStart", period.start),
    )
    .unique();
}

export async function sumTopUpRemaining(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
): Promise<number> {
  const rows = await ctx.db
    .query("aiTokenTopUps")
    .withIndex("by_clinic_and_status", (q) =>
      q.eq("clinicId", clinicId).eq("status", "succeeded"),
    )
    .collect();
  return rows.reduce((sum, row) => sum + Math.max(0, row.tokensRemaining), 0);
}

export async function getQuotaSnapshot(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  now: number,
): Promise<QuotaSnapshot> {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);

  const subscription = await buildClinicSubscriptionInfo(ctx, clinic, now);
  const period = await getCurrentBillingPeriod(ctx, clinicId, now);
  const usage = await findUsageRow(ctx, clinicId, period);
  const topUpAvailable = await sumTopUpRemaining(ctx, clinicId);
  const planAllowance = getAiTokenAllowanceForPlan(subscription.plan);
  const used = usage?.totalTokens ?? 0;
  const remaining = Math.max(0, planAllowance + topUpAvailable - used);

  return {
    planAllowance,
    topUpAvailable,
    used,
    remaining,
    periodStart: period.start,
    periodEnd: period.end,
  };
}

export async function assertHasTokens(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  estimatedTokens: number,
  now: number,
): Promise<QuotaSnapshot> {
  const snapshot = await getQuotaSnapshot(ctx, clinicId, now);
  if (snapshot.remaining < estimatedTokens) {
    throw new AppError(ERROR_CODES.AI_TOKEN_QUOTA_EXCEEDED);
  }
  return snapshot;
}

export interface RecordUsageInput {
  clinicId: Id<"clinics">;
  promptTokens: number;
  completionTokens: number;
  now: number;
}

export interface RecordUsageResult {
  totalTokens: number;
  costEstimateCents: number;
  drainedFromTopUps: number;
}

export async function recordUsage(
  ctx: MutationCtx,
  input: RecordUsageInput,
): Promise<RecordUsageResult> {
  const total = Math.max(0, input.promptTokens) + Math.max(0, input.completionTokens);
  const costPerMillion = PROVIDER_COST_PER_MILLION_USD[getActiveProviderId()] ?? 0;
  const costEstimateCents = Math.round((total / 1_000_000) * costPerMillion * 100);

  const period = await getCurrentBillingPeriod(ctx, input.clinicId, input.now);
  const existing = await findUsageRow(ctx, input.clinicId, period);

  if (existing) {
    await ctx.db.patch(existing._id, {
      promptTokens: existing.promptTokens + input.promptTokens,
      completionTokens: existing.completionTokens + input.completionTokens,
      totalTokens: existing.totalTokens + total,
      costEstimateCents: existing.costEstimateCents + costEstimateCents,
      updatedAt: input.now,
    });
  } else {
    await ctx.db.insert("aiTokenUsage", {
      clinicId: input.clinicId,
      periodStart: period.start,
      periodEnd: period.end,
      promptTokens: input.promptTokens,
      completionTokens: input.completionTokens,
      totalTokens: total,
      costEstimateCents,
      updatedAt: input.now,
    });
  }

  // After recording usage, drain top-ups if we exceeded plan allowance for the
  // period. We do this lazily here so quotas always reflect post-flight state.
  const drainedFromTopUps = await drainTopUpsIfNeeded(
    ctx,
    input.clinicId,
    input.now,
  );

  return { totalTokens: total, costEstimateCents, drainedFromTopUps };
}

async function drainTopUpsIfNeeded(
  ctx: MutationCtx,
  clinicId: Id<"clinics">,
  now: number,
): Promise<number> {
  const period = await getCurrentBillingPeriod(ctx, clinicId, now);
  const usage = await findUsageRow(ctx, clinicId, period);
  if (!usage) return 0;

  const clinic = await ctx.db.get(clinicId);
  if (!clinic) return 0;
  const subscription = await buildClinicSubscriptionInfo(ctx, clinic, now);
  const planAllowance = getAiTokenAllowanceForPlan(subscription.plan);

  const overflow = usage.totalTokens - planAllowance;
  if (overflow <= 0) return 0;

  const topUps = await ctx.db
    .query("aiTokenTopUps")
    .withIndex("by_clinic_and_status", (q) =>
      q.eq("clinicId", clinicId).eq("status", "succeeded"),
    )
    .collect();

  const sortedByOldest = topUps
    .filter((t) => t.tokensRemaining > 0)
    .sort((a, b) => a.createdAt - b.createdAt);

  let toDrain = overflow;
  let drained = 0;
  for (const topUp of sortedByOldest) {
    if (toDrain <= 0) break;
    const take = Math.min(toDrain, topUp.tokensRemaining);
    await ctx.db.patch(topUp._id, {
      tokensRemaining: topUp.tokensRemaining - take,
      updatedAt: now,
    });
    toDrain -= take;
    drained += take;
  }
  return drained;
}
