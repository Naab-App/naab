import type { LanguageModelUsage, ProviderMetadata } from "ai";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  calculateBillingPeriodEndTimestamp,
  getCurrentClinicSubscription,
  type SubscriptionPlanId,
} from "../lib/subscriptions";

type CreditCtx = Pick<MutationCtx, "db">;
type CreditReadCtx = Pick<QueryCtx, "db">;
type CreditAdminCtx = Pick<MutationCtx | QueryCtx, "db">;

type CreditPeriod = Doc<"clinicAiCreditPeriods">;
type UsageLedger = Doc<"clinicAiUsageLedger">;

type AiCreditFeature = "assistant_chat";
type AiCreditReleaseReason = "completed" | "failed" | "reservation_failed";
type AiCreditPricingSource = "openrouter_usage" | "token_estimate" | "none";

interface AiCreditCost {
  actualUsdMicros: number;
  pricingSource: AiCreditPricingSource;
}

export const AI_CREDIT_ALLOWANCE_USD_MICROS_BY_PLAN: Record<
  SubscriptionPlanId,
  number
> = {
  STARTER: 10_000_000,
  PROFESSIONAL: 20_000_000,
  ENTERPRISE: 50_000_000,
};

export const AI_CREDIT_RESERVATION_USD_MICROS = 50_000;

const FALLBACK_INPUT_USD_MICROS_PER_TOKEN = 0.00015;
const FALLBACK_OUTPUT_USD_MICROS_PER_TOKEN = 0.0006;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function usdToMicros(usd: number): number {
  return Math.max(0, Math.ceil(usd * 1_000_000));
}

function readOpenRouterCostUsd(
  providerMetadata: ProviderMetadata | undefined,
): number | null {
  if (!isRecord(providerMetadata) || !isRecord(providerMetadata.openrouter)) {
    return null;
  }

  const openrouter = providerMetadata.openrouter;
  if (!isRecord(openrouter.usage)) {
    return null;
  }

  return readNumber(openrouter.usage.cost);
}

function estimateUsageCostUsdMicros(usage: LanguageModelUsage): number {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;

  return Math.ceil(
    inputTokens * FALLBACK_INPUT_USD_MICROS_PER_TOKEN +
      outputTokens * FALLBACK_OUTPUT_USD_MICROS_PER_TOKEN,
  );
}

export function extractAiUsageCost(
  usage: LanguageModelUsage,
  providerMetadata: ProviderMetadata | undefined,
): AiCreditCost {
  const openRouterCostUsd = readOpenRouterCostUsd(providerMetadata);
  if (openRouterCostUsd !== null) {
    return {
      actualUsdMicros: usdToMicros(openRouterCostUsd),
      pricingSource: "openrouter_usage",
    };
  }

  const estimatedUsdMicros = estimateUsageCostUsdMicros(usage);
  if (estimatedUsdMicros > 0) {
    return {
      actualUsdMicros: estimatedUsdMicros,
      pricingSource: "token_estimate",
    };
  }

  return { actualUsdMicros: 0, pricingSource: "none" };
}

export function getRemainingUsdMicros(period: CreditPeriod): number {
  return (
    period.allowanceUsdMicros - period.spentUsdMicros - period.reservedUsdMicros
  );
}

function hasAiSubscriptionAccess(
  subscription: Doc<"clinicSubscriptions"> | null,
  timestamp: number,
): boolean {
  if (!subscription || subscription.deactivatedAt !== undefined) {
    return false;
  }

  if (subscription.status === "trialing") {
    return (
      subscription.trialEndsAt === undefined ||
      timestamp < subscription.trialEndsAt
    );
  }

  if (subscription.status === "active") {
    return true;
  }

  if (subscription.status === "past_due") {
    return (
      subscription.gracePeriodEndsAt !== undefined &&
      timestamp < subscription.gracePeriodEndsAt
    );
  }

  if (subscription.status === "canceled") {
    return (
      subscription.trialEndsAt !== undefined &&
      timestamp < subscription.trialEndsAt
    );
  }

  return false;
}

function resolvePeriodEndsAt(
  subscription: Doc<"clinicSubscriptions">,
  timestamp: number,
): number {
  const candidate =
    subscription.status === "trialing"
      ? (subscription.trialEndsAt ?? subscription.periodEndsAt)
      : subscription.periodEndsAt;

  if (candidate !== undefined && candidate > timestamp) {
    return candidate;
  }

  return calculateBillingPeriodEndTimestamp(timestamp);
}

function resolvePeriodStartedAt(
  subscription: Doc<"clinicSubscriptions">,
  timestamp: number,
): number {
  if (
    subscription.status === "trialing" &&
    subscription.trialStartedAt !== undefined &&
    subscription.trialStartedAt < timestamp
  ) {
    return subscription.trialStartedAt;
  }

  return timestamp;
}

async function getLatestActiveCreditPeriod(
  ctx: CreditReadCtx,
  clinicId: Id<"clinics">,
): Promise<CreditPeriod | null> {
  const activePeriods = await ctx.db
    .query("clinicAiCreditPeriods")
    .withIndex("by_clinic_status", (q) =>
      q.eq("clinicId", clinicId).eq("status", "active"),
    )
    .collect();

  return (
    activePeriods.sort((a, b) => b.periodStartedAt - a.periodStartedAt)[0] ??
    null
  );
}

async function closeCreditPeriod(
  ctx: CreditCtx,
  period: CreditPeriod,
  timestamp: number,
) {
  if (period.status === "closed") {
    return;
  }

  await ctx.db.patch(period._id, {
    status: "closed",
    reservedUsdMicros: 0,
    closedAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function closeActiveAiCreditPeriods(
  ctx: CreditCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
) {
  const activePeriods = await ctx.db
    .query("clinicAiCreditPeriods")
    .withIndex("by_clinic_status", (q) =>
      q.eq("clinicId", clinicId).eq("status", "active"),
    )
    .collect();

  await Promise.all(
    activePeriods.map((period) => closeCreditPeriod(ctx, period, timestamp)),
  );
}

export async function ensureCurrentAiCreditPeriod(
  ctx: CreditCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
): Promise<CreditPeriod> {
  const subscription = await getCurrentClinicSubscription(ctx, clinicId);
  if (!subscription || !hasAiSubscriptionAccess(subscription, timestamp)) {
    await closeActiveAiCreditPeriods(ctx, clinicId, timestamp);
    throw new AppError(ERROR_CODES.AI_CREDITS_EXHAUSTED);
  }

  const activePeriod = await getLatestActiveCreditPeriod(ctx, clinicId);
  if (activePeriod && activePeriod.periodEndsAt > timestamp) {
    return activePeriod;
  }

  if (activePeriod) {
    await closeCreditPeriod(ctx, activePeriod, timestamp);
  }

  const periodEndsAt = resolvePeriodEndsAt(subscription, timestamp);
  const periodStartedAt = activePeriod
    ? Math.max(activePeriod.periodEndsAt, timestamp)
    : resolvePeriodStartedAt(subscription, timestamp);

  const periodId = await ctx.db.insert("clinicAiCreditPeriods", {
    clinicId,
    subscriptionId: subscription._id,
    subscriptionVersion: subscription.version,
    plan: subscription.plan as SubscriptionPlanId,
    status: "active",
    periodStartedAt,
    periodEndsAt,
    allowanceUsdMicros:
      AI_CREDIT_ALLOWANCE_USD_MICROS_BY_PLAN[
        subscription.plan as SubscriptionPlanId
      ],
    spentUsdMicros: 0,
    reservedUsdMicros: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const period = await ctx.db.get(periodId);
  if (!period) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return period;
}

export async function syncAiCreditPeriodForSubscription(
  ctx: CreditCtx,
  input: {
    subscriptionId: Id<"clinicSubscriptions">;
    timestamp: number;
  },
) {
  const subscription = await ctx.db.get(input.subscriptionId);
  if (!subscription) {
    return null;
  }

  if (!hasAiSubscriptionAccess(subscription, input.timestamp)) {
    await closeActiveAiCreditPeriods(
      ctx,
      subscription.clinicId,
      input.timestamp,
    );
    return null;
  }

  return await ensureCurrentAiCreditPeriod(
    ctx,
    subscription.clinicId,
    input.timestamp,
  );
}

export async function reserveAiCredits(
  ctx: CreditCtx,
  input: {
    clinicId: Id<"clinics">;
    userId: Id<"users">;
    threadId: string;
    feature: AiCreditFeature;
    idempotencyKey: string;
    timestamp: number;
  },
): Promise<UsageLedger> {
  const existing = await ctx.db
    .query("clinicAiUsageLedger")
    .withIndex("by_idempotency", (q) =>
      q.eq("idempotencyKey", input.idempotencyKey),
    )
    .unique();
  if (existing) {
    return existing;
  }

  const period = await ensureCurrentAiCreditPeriod(
    ctx,
    input.clinicId,
    input.timestamp,
  );
  if (getRemainingUsdMicros(period) < AI_CREDIT_RESERVATION_USD_MICROS) {
    throw new AppError(ERROR_CODES.AI_CREDITS_EXHAUSTED);
  }

  await ctx.db.patch(period._id, {
    reservedUsdMicros:
      period.reservedUsdMicros + AI_CREDIT_RESERVATION_USD_MICROS,
    updatedAt: input.timestamp,
  });

  const ledgerId = await ctx.db.insert("clinicAiUsageLedger", {
    clinicId: input.clinicId,
    periodId: period._id,
    userId: input.userId,
    threadId: input.threadId,
    feature: input.feature,
    type: "reserve",
    status: "reserved",
    idempotencyKey: input.idempotencyKey,
    reservedUsdMicros: AI_CREDIT_RESERVATION_USD_MICROS,
    startedAt: input.timestamp,
    createdAt: input.timestamp,
    updatedAt: input.timestamp,
  });

  const ledger = await ctx.db.get(ledgerId);
  if (!ledger) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return ledger;
}

export async function settleAiCredits(
  ctx: CreditCtx,
  input: {
    reservationLedgerId: Id<"clinicAiUsageLedger">;
    usage: LanguageModelUsage;
    providerMetadata: ProviderMetadata | undefined;
    model: string;
    provider: string;
    timestamp: number;
  },
): Promise<AiCreditCost> {
  const reservation = await ctx.db.get(input.reservationLedgerId);
  if (!reservation || reservation.type !== "reserve") {
    return { actualUsdMicros: 0, pricingSource: "none" };
  }

  const cost = extractAiUsageCost(input.usage, input.providerMetadata);
  if (cost.actualUsdMicros <= 0) {
    return cost;
  }

  const period = await ctx.db.get(reservation.periodId);
  if (!period) {
    return cost;
  }

  await ctx.db.patch(period._id, {
    spentUsdMicros: period.spentUsdMicros + cost.actualUsdMicros,
    updatedAt: input.timestamp,
  });

  await ctx.db.insert("clinicAiUsageLedger", {
    clinicId: reservation.clinicId,
    periodId: reservation.periodId,
    reservationLedgerId: reservation._id,
    userId: reservation.userId,
    threadId: reservation.threadId,
    feature: reservation.feature,
    type: "usage",
    actualUsdMicros: cost.actualUsdMicros,
    usage: input.usage,
    providerMetadata: input.providerMetadata,
    pricingSource: cost.pricingSource,
    model: input.model,
    provider: input.provider,
    startedAt: reservation.startedAt,
    completedAt: input.timestamp,
    createdAt: input.timestamp,
    updatedAt: input.timestamp,
  });

  return cost;
}

export async function releaseAiCreditReservation(
  ctx: CreditCtx,
  input: {
    reservationLedgerId: Id<"clinicAiUsageLedger">;
    reason: AiCreditReleaseReason;
    timestamp: number;
  },
) {
  const reservation = await ctx.db.get(input.reservationLedgerId);
  if (
    !reservation ||
    reservation.type !== "reserve" ||
    reservation.status === "released"
  ) {
    return null;
  }

  const period = await ctx.db.get(reservation.periodId);
  const reservedUsdMicros = reservation.reservedUsdMicros ?? 0;
  if (period && reservedUsdMicros > 0) {
    await ctx.db.patch(period._id, {
      reservedUsdMicros: Math.max(
        0,
        period.reservedUsdMicros - reservedUsdMicros,
      ),
      updatedAt: input.timestamp,
    });
  }

  await ctx.db.patch(reservation._id, {
    status: "released",
    completedAt: input.timestamp,
    updatedAt: input.timestamp,
  });

  await ctx.db.insert("clinicAiUsageLedger", {
    clinicId: reservation.clinicId,
    periodId: reservation.periodId,
    reservationLedgerId: reservation._id,
    userId: reservation.userId,
    threadId: reservation.threadId,
    feature: reservation.feature,
    type: "release",
    releasedUsdMicros: reservedUsdMicros,
    reason: input.reason,
    startedAt: reservation.startedAt,
    completedAt: input.timestamp,
    createdAt: input.timestamp,
    updatedAt: input.timestamp,
  });

  return reservation._id;
}

export async function getClinicAiCreditSnapshot(
  ctx: CreditReadCtx,
  clinicId: Id<"clinics">,
  timestamp: number,
) {
  const subscription = await getCurrentClinicSubscription(ctx, clinicId);
  const activePeriod = await getLatestActiveCreditPeriod(ctx, clinicId);
  const plan = subscription?.plan as SubscriptionPlanId | undefined;
  const planAllowanceUsdMicros = plan
    ? AI_CREDIT_ALLOWANCE_USD_MICROS_BY_PLAN[plan]
    : 0;
  const allowanceUsdMicros = activePeriod
    ? activePeriod.allowanceUsdMicros
    : planAllowanceUsdMicros;

  return {
    allowanceUsdMicros,
    planAllowanceUsdMicros,
    overrideAllowanceUsdMicros:
      activePeriod?.overrideAllowanceUsdMicros ?? null,
    spentUsdMicros: activePeriod?.spentUsdMicros ?? 0,
    reservedUsdMicros: activePeriod?.reservedUsdMicros ?? 0,
    remainingUsdMicros: activePeriod ? getRemainingUsdMicros(activePeriod) : 0,
    periodStartedAt: activePeriod?.periodStartedAt ?? null,
    periodEndsAt: activePeriod?.periodEndsAt ?? null,
    plan: plan ?? null,
    hasAccess: hasAiSubscriptionAccess(subscription, timestamp),
  };
}

export async function setClinicAiCreditAllowanceOverride(
  ctx: CreditCtx,
  input: {
    clinicId: Id<"clinics">;
    overrideAllowanceUsdMicros: number | null;
    timestamp: number;
  },
) {
  const period = await ensureCurrentAiCreditPeriod(
    ctx,
    input.clinicId,
    input.timestamp,
  );
  const planAllowanceUsdMicros =
    AI_CREDIT_ALLOWANCE_USD_MICROS_BY_PLAN[period.plan as SubscriptionPlanId];
  const nextAllowanceUsdMicros =
    input.overrideAllowanceUsdMicros ?? planAllowanceUsdMicros;

  await ctx.db.patch(period._id, {
    allowanceUsdMicros: nextAllowanceUsdMicros,
    overrideAllowanceUsdMicros:
      input.overrideAllowanceUsdMicros ?? undefined,
    updatedAt: input.timestamp,
  });

  return await getClinicAiCreditSnapshot(
    ctx,
    input.clinicId,
    input.timestamp,
  );
}

export async function listClinicAiUsageLedgerEntries(
  ctx: CreditAdminCtx,
  input: {
    clinicId: Id<"clinics">;
    limit: number;
  },
) {
  const rows = await ctx.db
    .query("clinicAiUsageLedger")
    .withIndex("by_clinic_created", (q) => q.eq("clinicId", input.clinicId))
    .order("desc")
    .take(input.limit);

  return await Promise.all(
    rows.map(async (row) => {
      const user = row.userId ? await ctx.db.get(row.userId) : null;
      const userName =
        user?.name ??
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") ??
        null;

      return {
        id: row._id,
        periodId: row.periodId,
        userId: row.userId ?? null,
        userName: userName && userName.length > 0 ? userName : null,
        threadId: row.threadId ?? null,
        feature: row.feature,
        type: row.type,
        status: row.status ?? null,
        model: row.model ?? null,
        provider: row.provider ?? null,
        pricingSource: row.pricingSource ?? null,
        reservedUsdMicros: row.reservedUsdMicros ?? null,
        actualUsdMicros: row.actualUsdMicros ?? null,
        releasedUsdMicros: row.releasedUsdMicros ?? null,
        reason: row.reason ?? null,
        startedAt: row.startedAt,
        completedAt: row.completedAt ?? null,
        createdAt: row.createdAt,
      };
    }),
  );
}
