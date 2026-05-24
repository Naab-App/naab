import { useCallback, useMemo } from 'react';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import {
  subscriptions as subscriptionHooks,
  type SubscriptionPlansResponse
} from '@/lib/convex/data/subscriptions';
import { useTranslation } from 'react-i18next';
import { useSubscription } from '@/hooks/common/subscription';
import {
  BILLING_PLAN_TIER_ORDER,
  buildBillingPlan,
  isBillingPlanActionBlocked,
  toBillingPlanId
} from '@/hooks/pages/_app/settings/billing-plans.logic';
import { useBillingHistoryTable } from '@/hooks/pages/_app/settings/billing-history-table';
import { openWhatsApp } from '@/utils/common/whatsapp';

export type BillingHook = ReturnType<typeof useBilling>;

interface UseBillingOptions {
  enabled?: boolean;
}

function resolveBillingPlans(
  plansData: SubscriptionPlansResponse | undefined,
  currentPlanId: BillingPlanId | null
): BillingPlan[] {
  if (!plansData?.plans) {
    return BILLING_PLAN_TIER_ORDER.map((planId) =>
      buildBillingPlan(planId, currentPlanId)
    );
  }

  return plansData.plans.map((plan) =>
    buildBillingPlan(toBillingPlanId(plan.id) ?? 'starter', currentPlanId)
  );
}

export function useBilling(options: UseBillingOptions = {}) {
  const isEnabled = options.enabled ?? true;
  const { t, i18n } = useTranslation();
  const plansData = subscriptionHooks.useGetSubscriptionPlans(undefined, {
    enabled: isEnabled
  }).data;
  const subscriptionData = useSubscription({
    enabled: isEnabled
  });
  const currentPlanId = subscriptionData.plan;

  const plans = useMemo(
    () => resolveBillingPlans(plansData, currentPlanId),
    [currentPlanId, plansData]
  );

  const currentPlan = plans.find((plan) => plan.isCurrent) ?? null;

  const handlePlanAction = useCallback(
    (planId: BillingPlanId) => {
      if (isBillingPlanActionBlocked(planId, currentPlanId)) {
        return;
      }

      openWhatsApp();
    },
    [currentPlanId]
  );

  const { columns, data, action, labels } = useBillingHistoryTable({
    t,
    i18n,
    subscriptionData
  });

  return {
    plans,
    currentPlan,
    columns,
    data,
    action,
    labels,
    isLoading: isEnabled && subscriptionData.isLoading,
    subscriptionStatus: subscriptionData.status,
    isTrialing: subscriptionData.isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handlePlanAction
  };
}
