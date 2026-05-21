export const SUBSCRIPTION_PLAN_IDS = [
  'STARTER',
  'PROFESSIONAL',
  'ENTERPRISE'
] as const;

export const SUBSCRIPTION_STATUS_IDS = [
  'active',
  'trialing',
  'past_due',
  'canceled',
  'incomplete',
  'incomplete_expired',
  'unpaid',
  'paused'
] as const;

export const SUBSCRIPTION_SOURCE_IDS = [
  'system_trial',
  'owner_trial',
  'manual',
  'stripe',
  'admin'
] as const;

export const SUBSCRIPTION_TRANSITION_KIND_IDS = [
  'trial_expiry',
  'period_end'
] as const;

export type SubscriptionPlanId = (typeof SUBSCRIPTION_PLAN_IDS)[number];
export type SubscriptionStatusId = (typeof SUBSCRIPTION_STATUS_IDS)[number];
export type SubscriptionSourceId = (typeof SUBSCRIPTION_SOURCE_IDS)[number];
export type SubscriptionTransitionKind =
  (typeof SUBSCRIPTION_TRANSITION_KIND_IDS)[number];
export type SubscriptionStateId = SubscriptionStatusId | 'none';

export const BILLING_PLAN_IDS = [
  'starter',
  'professional',
  'enterprise'
] as const;

export type BillingPlanId = (typeof BILLING_PLAN_IDS)[number];

export function toBillingPlanId(plan: SubscriptionPlanId): BillingPlanId {
  return plan.toLowerCase() as BillingPlanId;
}

export function toSubscriptionPlanId(plan: BillingPlanId): SubscriptionPlanId {
  return plan.toUpperCase() as SubscriptionPlanId;
}

export const DEFAULT_STARTER_TRIAL_PLAN: SubscriptionPlanId = 'STARTER';
export const DEFAULT_TRIAL_DAYS = 90;
export const DEFAULT_MANUAL_BILLING_CYCLE_DAYS = 30;

export const TRIAL_DAYS_BY_PLAN: Record<SubscriptionPlanId, number> = {
  STARTER: DEFAULT_TRIAL_DAYS,
  PROFESSIONAL: DEFAULT_TRIAL_DAYS,
  ENTERPRISE: DEFAULT_TRIAL_DAYS
};
