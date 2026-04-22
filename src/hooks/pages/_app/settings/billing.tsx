import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { api } from '@/lib/app-data';
import {
  CheckCircleIcon,
  ClockIcon,
  ProhibitIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { BadgeProps } from '@/components/ui/badge';
import { Badge } from '@/components/ui/badge';
import { useSubscription } from '@/hooks/common/subscription';
import { useCurrencyStore } from '@/stores/currency';
import { formatDate } from '@/utils/common/date-format';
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

function toBillingPlanId(value: string | null | undefined): BillingPlanId | null {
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

interface SubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string;
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive';
}

export function useBilling() {
  const { t, i18n } = useTranslation();
  const [upgradingPlanId, setUpgradingPlanId] = useState<BillingPlanId | null>(
    null
  );
  const [isManagingSubscription, setIsManagingSubscription] = useState(false);

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const displayCurrency = useCurrencyStore((state) => state.stableCurrency);
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const currentPlanId = subscriptionData.plan;

  const changePlanMutation =
    api.subscriptions.hooks.useChangeSubscriptionPlan();
  const cancelMutation = api.subscriptions.hooks.useCancelSubscription();
  const restoreMutation = api.subscriptions.hooks.useRestoreSubscription();

  const { data: plansData } = api.subscriptions.hooks.useSubscriptionPlans();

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
          branchesLimit: 0,
          dentistsLimit: 0,
          patientsLimit: 0,
          isCurrent: planId === currentPlanId,
          actionLabelKey: getPlanActionLabelKey(planId, currentPlanId)
        };
      });
    }

    return plansData.plans.map((plan) => {
      const planId = toBillingPlanId(plan.id) ?? 'starter';
      const amounts = getSubscriptionPlanDisplayAmounts(planId, displayCurrency);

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
        branchesLimit: plan.limits.maxBranches,
        dentistsLimit: plan.limits.maxDentists,
        patientsLimit: plan.limits.maxPatients,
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
        await changePlanMutation.mutateAsync({
          clinicId: organizationId,
          plan: planId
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
        await restoreMutation.mutateAsync({
          clinicId: organizationId
        });
        toast.success(t('settings.billing.messages.subscriptionRestored'));
      } else {
        await cancelMutation.mutateAsync({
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

  const normalizedPlanId = subscriptionData.plan ?? 'starter';
  const normalizedStatusKey: SubscriptionInfo['status'] =
    subscriptionData.status === 'active' ||
    subscriptionData.status === 'trialing' ||
    subscriptionData.status === 'past_due' ||
    subscriptionData.status === 'canceled'
      ? subscriptionData.status
      : 'inactive';

  const subscriptionInfo: SubscriptionInfo | null =
    subscriptionData.subscription &&
    subscriptionData.plan
      ? {
          id: subscriptionData.subscription.id ?? subscriptionData.plan,
          plan: normalizedPlanId,
          periodEnd: subscriptionData.subscription.periodEnd ?? '',
          status: normalizedStatusKey
        }
      : null;

  const data: SubscriptionInfo[] = subscriptionInfo ? [subscriptionInfo] : [];

  const statusMeta: Record<
    SubscriptionInfo['status'],
    { variant: BadgeProps['variant']; icon: ReactNode }
  > = {
    active: {
      variant: 'success',
      icon: <CheckCircleIcon weight="bold" />
    },
    trialing: {
      variant: 'warning',
      icon: <ClockIcon weight="bold" />
    },
    past_due: {
      variant: 'destructive',
      icon: <WarningCircleIcon weight="bold" />
    },
    canceled: {
      variant: 'secondary',
      icon: <ProhibitIcon weight="bold" />
    },
    inactive: {
      variant: 'outline',
      icon: <ProhibitIcon weight="bold" />
    }
  };

  const columns: ColumnDef<SubscriptionInfo>[] = [
    {
      accessorKey: 'plan',
      header: t('settings.billing.history.columns.plan'),
      cell: (info) => {
        const planId = info.getValue<BillingPlanId>();

        return (
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <ReceiptIcon className="size-5 text-primary" weight="duotone" />
            </div>
            <Badge variant="default">
              {t(`settings.billing.plans.${planId}.name`)}
            </Badge>
          </div>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('settings.billing.history.columns.status'),
      cell: (info) => {
        const status = info.getValue<SubscriptionInfo['status']>();
        const meta = statusMeta[status] ?? statusMeta.inactive;

        return (
          <Badge variant={meta.variant} icon={meta.icon}>
            {t(`settings.billing.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'periodEnd',
      header: t('settings.billing.history.columns.renewalDate'),
      cell: (info) => {
        const periodEnd = info.getValue<string>();
        if (!periodEnd) {
          return <span className="text-text-secondary">-</span>;
        }

        return (
          <span className="text-text-primary">
            {formatDate(i18n.language, periodEnd)}
          </span>
        );
      }
    }
  ];

  const action: DataTableAction | undefined = subscriptionData.subscription
    ? {
        label: subscriptionData.cancelAtPeriodEnd
          ? t('settings.billing.restorePlan')
          : t('settings.billing.cancelAtPeriodEnd'),
        onClick: handleManageSubscription,
        icon: subscriptionData.cancelAtPeriodEnd
          ? CheckCircleIcon
          : ProhibitIcon,
        loading: isManagingSubscription
      }
    : undefined;

  const labels = {
    entriesKey: 'settings.billing.history.subscriptions',
    entriesIcon: ReceiptIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.subscriptions'),
    previousLabel: t('settings.billing.history.previous'),
    nextLabel: t('settings.billing.history.next'),
    documentsKey: 'settings.billing.history.subscriptionsDocuments',
    emptyTitle: t('settings.billing.history.emptyTitle'),
    emptyDescription: t('settings.billing.history.emptyDescription'),
    emptyIcon: ReceiptIcon
  };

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
