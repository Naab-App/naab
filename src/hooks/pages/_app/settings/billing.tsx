import { useCallback, useMemo, useState } from 'react';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscription } from '@/hooks/common/subscription';
import { useBillingHistoryTable } from '@/hooks/pages/_app/settings/billing-history-table';
import { useCurrencyStore } from '@/stores/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';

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

export function useBilling() {
  const { t, i18n } = useTranslation();
  const [upgradingPlanId, setUpgradingPlanId] = useState<BillingPlanId | null>(
    null
  );
  const [isManagingSubscription, setIsManagingSubscription] = useState(false);

  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinicData = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const plansData = useQuery(
    convexApi.subscriptions.getPlans,
    authedQuerySkip ? 'skip' : {}
  );
  const displayCurrency = useCurrencyStore((state) => state.stableCurrency);
  const organizationId = activeClinicData?.id;
  const subscriptionData = useSubscription(organizationId);
  const currentPlanId = subscriptionData.plan;

  const changePlanMutation = useMutation(convexApi.subscriptions.changePlan);
  const cancelMutation = useMutation(convexApi.subscriptions.cancel);
  const restoreMutation = useMutation(convexApi.subscriptions.restore);

  const plans: BillingPlan[] = useMemo(() => {
    if (!plansData?.plans) {
      return BILLING_PLAN_TIER_ORDER.map((planId) => {
        const amounts = getSubscriptionPlanDisplayAmounts(
          planId,
          displayCurrency
        );

        return {
          id: planId,
          nameKey: PLAN_UI_META[planId].nameKey,
          descriptionKey: PLAN_UI_META[planId].descriptionKey,
          price: amounts.annualPerMonth,
          priceAnnual: amounts.annualPerMonth,
          isCurrent: planId === currentPlanId,
          actionLabelKey: getPlanActionLabelKey(planId, currentPlanId)
        };
      });
    }

    return plansData.plans.map((plan) => {
      const planId = toBillingPlanId(plan.id) ?? 'starter';
      const amounts = getSubscriptionPlanDisplayAmounts(
        planId,
        displayCurrency
      );

      return {
        id: planId,
        nameKey:
          PLAN_UI_META[planId]?.nameKey ??
          `settings.billing.plans.${planId}.name`,
        descriptionKey:
          PLAN_UI_META[planId]?.descriptionKey ??
          `settings.billing.plans.${planId}.description`,
        price: amounts.annualPerMonth,
        priceAnnual: amounts.annualPerMonth,
        isCurrent: planId === currentPlanId,
        actionLabelKey: getPlanActionLabelKey(planId, currentPlanId)
      };
    });
  }, [currentPlanId, displayCurrency, plansData]);

  const currentPlan = plans.find((plan) => plan.isCurrent) ?? null;

  const handleUpgrade = useCallback(
    async (planId: BillingPlanId) => {
      if (!organizationId) {
        toast.error(t('settings.billing.errors.noOrganization'));

        return;
      }

      if (upgradingPlanId || planId === currentPlanId) {
        return;
      }

      setUpgradingPlanId(planId);
      try {
        await changePlanMutation({
          clinicId: organizationId,
          plan: planId.toUpperCase() as 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE'
        });
        toast.success(t('settings.billing.messages.planUpdated'));
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setUpgradingPlanId(null);
      }
    },
    [changePlanMutation, currentPlanId, organizationId, t, upgradingPlanId]
  );

  const handleManageSubscription = useCallback(async () => {
    if (!organizationId || !subscriptionData.subscription) {
      toast.error(t('settings.billing.errors.noOrganization'));

      return;
    }

    if (isManagingSubscription) {
      return;
    }

    setIsManagingSubscription(true);
    try {
      if (subscriptionData.cancelAtPeriodEnd) {
        await restoreMutation({
          clinicId: organizationId
        });
        toast.success(t('settings.billing.messages.subscriptionRestored'));
      } else {
        await cancelMutation({
          clinicId: organizationId
        });
        toast.success(t('settings.billing.messages.subscriptionCanceled'));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsManagingSubscription(false);
    }
  }, [
    cancelMutation,
    isManagingSubscription,
    organizationId,
    restoreMutation,
    subscriptionData.cancelAtPeriodEnd,
    subscriptionData.subscription,
    t
  ]);

  const { columns, data, action, labels } = useBillingHistoryTable({
    t,
    i18n,
    subscriptionData,
    isManagingSubscription,
    handleManageSubscription
  });

  return {
    plans,
    displayCurrency,
    currentPlan,
    columns,
    data,
    action,
    labels,
    isLoading: subscriptionData.isLoading,
    upgradingPlanId,
    isManagingSubscription,
    subscriptionStatus: subscriptionData.status,
    isTrialing: subscriptionData.isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handleUpgrade,
    handleManageSubscription
  };
}
