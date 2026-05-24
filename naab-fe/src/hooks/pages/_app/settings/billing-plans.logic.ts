import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';

export const BILLING_PLAN_TIER_ORDER = [
  'starter',
  'professional',
  'enterprise'
] as const satisfies readonly BillingPlanId[];

const BILLING_PLAN_IDS = new Set<string>(BILLING_PLAN_TIER_ORDER);

const PLAN_UI_META: Record<
  BillingPlanId,
  {
    nameKey: string;
    descriptionKey: string;
  }
> = {
  starter: {
    nameKey: 'settings.billing.plans.starter.name',
    descriptionKey: 'settings.billing.plans.starter.description'
  },
  professional: {
    nameKey: 'settings.billing.plans.professional.name',
    descriptionKey: 'settings.billing.plans.professional.description'
  },
  enterprise: {
    nameKey: 'settings.billing.plans.enterprise.name',
    descriptionKey: 'settings.billing.plans.enterprise.description'
  }
};

function billingPlanTierIndex(planId: BillingPlanId): number {
  return BILLING_PLAN_TIER_ORDER.indexOf(planId);
}

function isPreviousBillingPlan(
  planId: BillingPlanId,
  currentPlanId: BillingPlanId | null
): boolean {
  if (!currentPlanId) {
    return false;
  }

  return billingPlanTierIndex(planId) < billingPlanTierIndex(currentPlanId);
}

export function toBillingPlanId(
  value: string | null | undefined
): BillingPlanId | null {
  if (!value) {
    return null;
  }

  const normalized = value.toLowerCase();
  if (!BILLING_PLAN_IDS.has(normalized)) {
    return null;
  }

  return normalized as BillingPlanId;
}

function getPlanActionLabelKey(
  planId: BillingPlanId,
  currentPlanId: BillingPlanId | null
) {
  if (planId === currentPlanId) {
    return 'settings.billing.currentPlan';
  }

  if (!currentPlanId) {
    return 'settings.billing.choosePlan';
  }

  return billingPlanTierIndex(planId) > billingPlanTierIndex(currentPlanId)
    ? 'settings.billing.upgradePlan'
    : 'settings.billing.switchPlan';
}

export function buildBillingPlan(
  planId: BillingPlanId,
  currentPlanId: BillingPlanId | null
): BillingPlan {
  const amounts = getSubscriptionPlanDisplayAmounts(planId);
  const meta = PLAN_UI_META[planId];

  return {
    id: planId,
    nameKey: meta.nameKey,
    descriptionKey: meta.descriptionKey,
    price: amounts.monthlyPerMonth,
    priceAnnual: amounts.annualPerMonth,
    isCurrent: planId === currentPlanId,
    actionLabelKey: getPlanActionLabelKey(planId, currentPlanId),
    actionDisabled: isPreviousBillingPlan(planId, currentPlanId)
  };
}

export function isBillingPlanActionBlocked(
  planId: BillingPlanId,
  currentPlanId: BillingPlanId | null
): boolean {
  return (
    planId === currentPlanId || isPreviousBillingPlan(planId, currentPlanId)
  );
}
