import {
  PRICING_PLAN_TIER_ORDER,
  type PricingPlanId
} from '@/constants/pages/_app/side-bar/pricing-dialog-plans';

function pricingPlanTierIndex(planId: PricingPlanId): number {
  return PRICING_PLAN_TIER_ORDER.indexOf(planId);
}

export function isPreviousPricingPlan(
  planId: PricingPlanId,
  currentPlanId: PricingPlanId | null
): boolean {
  if (!currentPlanId) {
    return false;
  }

  return pricingPlanTierIndex(planId) < pricingPlanTierIndex(currentPlanId);
}

export function toPricingPlanId(
  value: string | null | undefined
): PricingPlanId | null {
  if (!value) {
    return null;
  }

  const normalized = value.toLowerCase();
  if (
    normalized === 'starter' ||
    normalized === 'professional' ||
    normalized === 'enterprise'
  ) {
    return normalized;
  }

  return null;
}

export function getPlanActionLabelKey(
  planId: PricingPlanId,
  currentPlanId: PricingPlanId | null
) {
  if (planId === currentPlanId) {
    return 'pricingDialog.currentPlan';
  }

  if (!currentPlanId) {
    return 'pricingDialog.choosePlan';
  }

  return pricingPlanTierIndex(planId) > pricingPlanTierIndex(currentPlanId)
    ? 'pricingDialog.upgradePlan'
    : 'pricingDialog.switchPlan';
}
