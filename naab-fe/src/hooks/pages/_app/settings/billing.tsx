import { useCallback, useMemo } from 'react';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { subscriptions as subscriptionHooks } from '@/lib/convex/data/subscriptions';
import { useTranslation } from 'react-i18next';
import { useSubscription } from '@/hooks/common/subscription';
import { useBillingHistoryTable } from '@/hooks/pages/_app/settings/billing-history-table';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';
import { openWhatsApp } from '@/utils/common/whatsapp';

const BILLING_PLAN_TIER_ORDER = [
  'starter',
  'professional',
  'enterprise'
] as const satisfies readonly BillingPlanId[];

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

function toBillingPlanId(
  value: string | null | undefined
): BillingPlanId | null {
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

export type BillingHook = ReturnType<typeof useBilling>;

interface UseBillingOptions {
  enabled?: boolean;
}

export function useBilling(options: UseBillingOptions = {}) {
  const isEnabled = options.enabled ?? true;
  const { t, i18n } = useTranslation();
  const activeClinicData = clinicHooks.useGetActiveClinicSelection({
    enabled: isEnabled
  }).data;
  const plansData = subscriptionHooks.useGetSubscriptionPlans(undefined, {
    enabled: isEnabled
  }).data;
  const organizationId = activeClinicData?.id;
  const subscriptionData = useSubscription(organizationId, {
    enabled: isEnabled
  });
  const currentPlanId = subscriptionData.plan;

  const plans: BillingPlan[] = useMemo(() => {
    if (!plansData?.plans) {
      return BILLING_PLAN_TIER_ORDER.map((planId) => {
        const amounts = getSubscriptionPlanDisplayAmounts(planId);

        return {
          id: planId,
          nameKey: PLAN_UI_META[planId].nameKey,
          descriptionKey: PLAN_UI_META[planId].descriptionKey,
          price: amounts.monthlyPerMonth,
          priceAnnual: amounts.annualPerMonth,
          isCurrent: planId === currentPlanId,
          actionLabelKey: getPlanActionLabelKey(planId, currentPlanId),
          actionDisabled: isPreviousBillingPlan(planId, currentPlanId)
        };
      });
    }

    return plansData.plans.map((plan) => {
      const planId = toBillingPlanId(plan.id) ?? 'starter';
      const amounts = getSubscriptionPlanDisplayAmounts(planId);

      return {
        id: planId,
        nameKey:
          PLAN_UI_META[planId]?.nameKey ??
          `settings.billing.plans.${planId}.name`,
        descriptionKey:
          PLAN_UI_META[planId]?.descriptionKey ??
          `settings.billing.plans.${planId}.description`,
        price: amounts.monthlyPerMonth,
        priceAnnual: amounts.annualPerMonth,
        isCurrent: planId === currentPlanId,
        actionLabelKey: getPlanActionLabelKey(planId, currentPlanId),
        actionDisabled: isPreviousBillingPlan(planId, currentPlanId)
      };
    });
  }, [currentPlanId, plansData]);

  const currentPlan = plans.find((plan) => plan.isCurrent) ?? null;

  const handlePlanAction = useCallback(
    (planId: BillingPlanId) => {
      if (
        planId === currentPlanId ||
        isPreviousBillingPlan(planId, currentPlanId)
      ) {
        return;
      }

      openWhatsApp();
    },
    [currentPlanId]
  );

  const { columns, data, action, labels, searchFields } =
    useBillingHistoryTable({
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
    searchFields,
    isLoading: isEnabled && subscriptionData.isLoading,
    subscriptionStatus: subscriptionData.status,
    isTrialing: subscriptionData.isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handlePlanAction
  };
}
