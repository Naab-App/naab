import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { authedMutation, authedQuery } from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { now } from "./model/clinical/common";
import {
  getClinicAiCreditSnapshot,
  listClinicAiUsageLedgerEntries,
  setClinicAiCreditAllowanceOverride,
} from "./model/clinicAiCredits";

const nullableNumberValidator = v.union(v.number(), v.null());
const nullableStringValidator = v.union(v.string(), v.null());

const aiCreditSnapshotValidator = v.object({
  allowanceUsdMicros: v.number(),
  planAllowanceUsdMicros: v.number(),
  overrideAllowanceUsdMicros: nullableNumberValidator,
  spentUsdMicros: v.number(),
  reservedUsdMicros: v.number(),
  remainingUsdMicros: v.number(),
  periodStartedAt: nullableNumberValidator,
  periodEndsAt: nullableNumberValidator,
  plan: v.union(
    v.literal("STARTER"),
    v.literal("PROFESSIONAL"),
    v.literal("ENTERPRISE"),
    v.null(),
  ),
  hasAccess: v.boolean(),
});

const aiCreditLedgerEntryValidator = v.object({
  id: v.id("clinicAiUsageLedger"),
  periodId: v.id("clinicAiCreditPeriods"),
  userId: v.union(v.id("users"), v.null()),
  userName: nullableStringValidator,
  threadId: nullableStringValidator,
  feature: v.string(),
  type: v.union(v.literal("reserve"), v.literal("usage"), v.literal("release")),
  status: v.union(
    v.literal("reserved"),
    v.literal("settled"),
    v.literal("released"),
    v.null(),
  ),
  model: nullableStringValidator,
  provider: nullableStringValidator,
  pricingSource: v.union(
    v.literal("openrouter_usage"),
    v.literal("token_estimate"),
    v.literal("none"),
    v.null(),
  ),
  reservedUsdMicros: nullableNumberValidator,
  actualUsdMicros: nullableNumberValidator,
  releasedUsdMicros: nullableNumberValidator,
  reason: nullableStringValidator,
  startedAt: v.number(),
  completedAt: nullableNumberValidator,
  createdAt: v.number(),
});

function assertSuperAdmin(ctx: { currentUser: { isSuperAdmin?: boolean } }) {
  if (!ctx.currentUser.isSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

async function assertClinicExists(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  clinicId: Id<"clinics">,
) {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }
}

export const adminGetClinicAiCredits = authedQuery({
  args: {
    clinicId: v.id("clinics"),
    currentTimestamp: v.optional(v.number()),
  },
  returns: aiCreditSnapshotValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    await assertClinicExists(ctx, args.clinicId);

    return await getClinicAiCreditSnapshot(
      ctx,
      args.clinicId,
      args.currentTimestamp ?? now(),
    );
  },
});

export const adminListClinicAiUsageLedger = authedQuery({
  args: {
    clinicId: v.id("clinics"),
    limit: v.optional(v.number()),
  },
  returns: v.array(aiCreditLedgerEntryValidator),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    await assertClinicExists(ctx, args.clinicId);

    return await listClinicAiUsageLedgerEntries(ctx, {
      clinicId: args.clinicId,
      limit: Math.min(Math.max(Math.floor(args.limit ?? 8), 1), 25),
    });
  },
});

export const adminSetClinicAiCreditAllowanceOverride = authedMutation({
  args: {
    clinicId: v.id("clinics"),
    overrideAllowanceUsdMicros: nullableNumberValidator,
  },
  returns: aiCreditSnapshotValidator,
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    await assertClinicExists(ctx, args.clinicId);

    return await setClinicAiCreditAllowanceOverride(ctx, {
      clinicId: args.clinicId,
      overrideAllowanceUsdMicros: args.overrideAllowanceUsdMicros,
      timestamp: now(),
    });
  },
});
