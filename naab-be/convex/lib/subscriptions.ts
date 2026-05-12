import type { Value } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { literalUnion } from "./validators";

export const SUBSCRIPTION_PLAN_IDS = [
  "STARTER",
  "PROFESSIONAL",
  "ENTERPRISE",
] as const;

export const SUBSCRIPTION_STATUS_IDS = [
  "active",
  "trialing",
  "past_due",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "unpaid",
  "paused",
] as const;

export const SUBSCRIPTION_SOURCE_IDS = [
  "system_trial",
  "owner_trial",
  "manual",
  "stripe",
  "admin",
] as const;

export const SUBSCRIPTION_TRANSITION_KIND_IDS = [
  "trial_expiry",
  "period_end",
] as const;

export type SubscriptionPlanId = (typeof SUBSCRIPTION_PLAN_IDS)[number];
export type SubscriptionStatusId = (typeof SUBSCRIPTION_STATUS_IDS)[number];
export type SubscriptionSourceId = (typeof SUBSCRIPTION_SOURCE_IDS)[number];
export type SubscriptionTransitionKind =
  (typeof SUBSCRIPTION_TRANSITION_KIND_IDS)[number];
export type SubscriptionStateId = SubscriptionStatusId | "none";

export interface ClinicSubscriptionInfo {
  clinicId: string;
  plan: SubscriptionPlanId;
  status: SubscriptionStateId;
  billingReferenceId: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  gracePeriodEnd: string | null;
  hasAccess: boolean;
}

export interface SubscriptionPlanCatalogItem {
  id: SubscriptionPlanId;
  name: string;
  trialDays: number;
}

export const subscriptionPlanValidator = literalUnion(SUBSCRIPTION_PLAN_IDS);
export const subscriptionStatusValidator = literalUnion(
  SUBSCRIPTION_STATUS_IDS,
);
export const subscriptionSourceValidator = literalUnion(
  SUBSCRIPTION_SOURCE_IDS,
);
export const subscriptionTransitionKindValidator = literalUnion(
  SUBSCRIPTION_TRANSITION_KIND_IDS,
);

export const DEFAULT_STARTER_TRIAL_PLAN: SubscriptionPlanId = "STARTER";
export const DEFAULT_MANUAL_BILLING_CYCLE_DAYS = 30;

export const TRIAL_DAYS_BY_PLAN: Record<SubscriptionPlanId, number> = {
  STARTER: 14,
  PROFESSIONAL: 14,
  ENTERPRISE: 14,
};

/**
 * Monthly AI assistant token allowance per subscription plan. Allowance is
 * consumed by `prompt_tokens + completion_tokens` from each LLM call. Top-ups
 * purchased via Stripe stack on top of this allowance and are drained first.
 */
export const AI_TOKEN_ALLOWANCE_BY_PLAN: Record<SubscriptionPlanId, number> = {
  STARTER: 100_000,
  PROFESSIONAL: 1_000_000,
  ENTERPRISE: 10_000_000,
};

/**
 * Allowance applied when no clinic subscription row exists (e.g. brand new
 * clinic or super-admin debug). Mirrors STARTER so the assistant remains
 * usable during trial.
 */
export const AI_TOKEN_ALLOWANCE_FOR_NO_PLAN = AI_TOKEN_ALLOWANCE_BY_PLAN.STARTER;

export function getAiTokenAllowanceForPlan(
  plan: SubscriptionPlanId | null | undefined,
): number {
  if (!plan) return AI_TOKEN_ALLOWANCE_FOR_NO_PLAN;
  return AI_TOKEN_ALLOWANCE_BY_PLAN[plan] ?? AI_TOKEN_ALLOWANCE_FOR_NO_PLAN;
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlanCatalogItem[] =
  SUBSCRIPTION_PLAN_IDS.map((planId) => ({
    id: planId,
    name: planId.charAt(0) + planId.slice(1).toLowerCase(),
    trialDays: TRIAL_DAYS_BY_PLAN[planId],
  }));

export function toMsFromDays(days: number): number {
  return days * 24 * 60 * 60 * 1000;
}

export function calculateBillingPeriodEndTimestamp(
  startTimestamp: number,
  days = DEFAULT_MANUAL_BILLING_CYCLE_DAYS,
): number {
  return startTimestamp + toMsFromDays(days);
}

export function calculateTrialEndTimestamp(
  plan: SubscriptionPlanId,
  startTimestamp: number,
): number {
  return startTimestamp + toMsFromDays(TRIAL_DAYS_BY_PLAN[plan]);
}

export async function getCurrentClinicSubscription(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Doc<"clinics">["_id"],
) {
  return await ctx.db
    .query("clinicSubscriptions")
    .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
    .unique();
}

function isTrialExpired(
  subscription: Doc<"clinicSubscriptions"> | null,
  now: number,
): boolean {
  if (!subscription?.trialEndsAt) {
    return false;
  }

  return now >= subscription.trialEndsAt;
}

function isInGracePeriod(
  subscription: Doc<"clinicSubscriptions"> | null,
  now: number,
): boolean {
  if (!subscription?.gracePeriodEndsAt) {
    return false;
  }

  return now < subscription.gracePeriodEndsAt;
}

export function hasSubscriptionAccess(
  subscription: Doc<"clinicSubscriptions"> | null,
  trialExpired: boolean,
  inGracePeriod: boolean,
): boolean {
  if (!subscription || subscription.deactivatedAt !== undefined) {
    return false;
  }

  if (subscription.status === "trialing") {
    return !trialExpired;
  }

  if (subscription.status === "active") {
    return true;
  }

  if (subscription.status === "past_due") {
    return inGracePeriod;
  }

  if (subscription.status === "canceled") {
    return subscription.trialEndsAt !== undefined && !trialExpired;
  }

  return false;
}

export async function buildClinicSubscriptionInfo(
  ctx: Pick<QueryCtx, "db">,
  clinic: Doc<"clinics">,
  currentTimestamp: number,
): Promise<ClinicSubscriptionInfo> {
  const subscription = await getCurrentClinicSubscription(ctx, clinic._id);
  const trialExpired = isTrialExpired(subscription, currentTimestamp);
  const inGracePeriod = isInGracePeriod(subscription, currentTimestamp);
  const plan = (subscription?.plan ??
    DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;
  const status = (subscription?.status ?? "none") as SubscriptionStateId;

  return {
    clinicId: clinic._id,
    plan,
    status,
    billingReferenceId: clinic.ownerId,
    trialEnd:
      subscription?.trialEndsAt !== undefined
        ? new Date(subscription.trialEndsAt).toISOString()
        : null,
    periodEnd:
      subscription?.periodEndsAt !== undefined
        ? new Date(subscription.periodEndsAt).toISOString()
        : null,
    cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
    stripeSubscriptionId: subscription?.stripeSubscriptionId ?? null,
    isTrialExpired: trialExpired,
    isInGracePeriod: inGracePeriod,
    gracePeriodEnd:
      subscription?.gracePeriodEndsAt !== undefined
        ? new Date(subscription.gracePeriodEndsAt).toISOString()
        : null,
    hasAccess: hasSubscriptionAccess(subscription, trialExpired, inGracePeriod),
  };
}

export function mergeConsumedTrialPlans(
  consumedPlans: readonly SubscriptionPlanId[] | undefined,
  nextPlan: SubscriptionPlanId,
): SubscriptionPlanId[] {
  const merged = new Set(consumedPlans ?? []);
  merged.add(nextPlan);
  return [...merged];
}

export function isSubscriptionPlanId(
  value: Value,
): value is SubscriptionPlanId {
  return (
    typeof value === "string" && SUBSCRIPTION_PLAN_IDS.includes(value as never)
  );
}
