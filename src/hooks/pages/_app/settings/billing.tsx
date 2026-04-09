import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { api } from '@/api';
import { onSettledSubscription } from '@/api/subscriptions/cache-utils';
import {
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  ProhibitIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { BadgeProps } from '@/components/ui/badge';
import { Badge } from '@/components/ui/badge';
import { useSubscription } from '@/hooks/common/use-subscription';
import { useCurrencyStore } from '@/stores/currency';
import { formatDate } from '@/utils/common/date-format';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { getStripeLocale } from '@/utils/common/stripe-locale';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';

const BILLING_PLAN_TIER_ORDER = [
  'starter',
  'professional',
  'enterprise'
] as const satisfies readonly BillingPlanId[];

function billingPlanTierIndex(planId: BillingPlanId): number {
  return BILLING_PLAN_TIER_ORDER.indexOf(planId);
}

const PLAN_UI_META: Record<
  string,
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

export type BillingHook = ReturnType<typeof useBilling>;

interface SubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string;
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive';
}

export function useBilling() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/_app/settings' });
  const queryClient = useQueryClient();
  const [upgradingPlanId, setUpgradingPlanId] = useState<BillingPlanId | null>(
    null
  );
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const displayCurrency = useCurrencyStore((state) => state.stableCurrency);
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = api.subscriptions.hooks.useUpgradeSubscription();
  const billingPortalMutation =
    api.subscriptions.hooks.useCreateBillingPortal();
  const currentPlanId = subscriptionData.plan;
  const billingReferenceId = subscriptionData.billingReferenceId;
  const isTrialing = subscriptionData.isTrialing;
  const isActive = subscriptionData.isActive;
  const stripeSubscriptionId =
    subscriptionData.subscription?.stripeSubscriptionId;

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const billingParam = urlParams.get('billing');

    if (billingParam !== 'portal') {
      return;
    }

    onSettledSubscription(queryClient);

    navigate({
      to: '/settings',
      search: { tab: search.tab ?? 'billing' },
      replace: true
    });
  }, [navigate, queryClient, search.tab]);

  const { data: plansData } = api.subscriptions.hooks.useSubscriptionPlans();

  const plans: BillingPlan[] = useMemo(() => {
    const highestTierIndex = BILLING_PLAN_TIER_ORDER.length - 1;
    const currentTierIndex =
      currentPlanId != null
        ? billingPlanTierIndex(currentPlanId as BillingPlanId)
        : -1;
    const isOnHighestPaidTier =
      currentTierIndex >= 0 && currentTierIndex === highestTierIndex;

    const withContactRules = (
      row: Omit<BillingPlan, 'contactActionDisabled'>
    ): BillingPlan => {
      const tierIndex = billingPlanTierIndex(row.id);
      const contactActionDisabled =
        !isTrialing &&
        isOnHighestPaidTier &&
        tierIndex >= 0 &&
        tierIndex < highestTierIndex;

      return { ...row, contactActionDisabled };
    };

    if (!plansData?.plans) {
      return Object.entries(PLAN_UI_META).map(([id, meta]) => {
        const amounts = getSubscriptionPlanDisplayAmounts(id, displayCurrency);

        return withContactRules({
          id: id as BillingPlanId,
          nameKey: meta.nameKey,
          descriptionKey: meta.descriptionKey,
          price: amounts.annualPerMonth,
          priceAnnual: amounts.annualPerMonth,
          branchesLimit: 0,
          dentistsLimit: 0,
          patientsLimit: 0,
          isCurrent: id === currentPlanId
        });
      });
    }

    return plansData.plans.map((plan) => {
      const meta = PLAN_UI_META[plan.id.toLowerCase()];
      const amounts = getSubscriptionPlanDisplayAmounts(
        plan.id.toLowerCase(),
        displayCurrency
      );

      return withContactRules({
        id: plan.id.toLowerCase() as BillingPlanId,
        nameKey:
          meta?.nameKey ??
          `settings.billing.plans.${plan.id.toLowerCase()}.name`,
        descriptionKey:
          meta?.descriptionKey ??
          `settings.billing.plans.${plan.id.toLowerCase()}.description`,
        price: amounts.annualPerMonth,
        priceAnnual: amounts.annualPerMonth,
        branchesLimit: plan.limits.maxBranches,
        dentistsLimit: plan.limits.maxDentists,
        patientsLimit: plan.limits.maxPatients,
        isCurrent: plan.id.toLowerCase() === currentPlanId
      });
    });
  }, [plansData, currentPlanId, displayCurrency, isTrialing]);

  const currentPlan = plans.find((p) => p.isCurrent) ?? null;

  const handleUpgrade = useCallback(
    async (planId: BillingPlanId) => {
      if (!organizationId || !billingReferenceId) {
        toast.error(t('settings.billing.errors.noOrganization'));

        return;
      }

      if (upgradingPlanId) {
        return;
      }

      if (planId === currentPlanId) {
        return;
      }

      const hasExistingSubscription = isTrialing || isActive;

      setUpgradingPlanId(planId);
      try {
        const result = await upgradeMutation.mutateAsync({
          plan: planId,
          referenceId: billingReferenceId,
          successUrl: `${window.location.origin}/?subscription=success`,
          cancelUrl: `${window.location.origin}/?subscription=cancelled`,
          disableRedirect: false,
          ...(hasExistingSubscription && stripeSubscriptionId
            ? { subscriptionId: stripeSubscriptionId }
            : {})
        });
        const checkoutUrl = (result as { url?: string })?.url;
        if (checkoutUrl) {
          window.location.href = checkoutUrl;
        } else {
          setUpgradingPlanId(null);
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error));
        setUpgradingPlanId(null);
      }
    },
    [
      billingReferenceId,
      organizationId,
      currentPlanId,
      upgradingPlanId,
      upgradeMutation,
      t,
      isTrialing,
      isActive,
      stripeSubscriptionId
    ]
  );

  const handleOpenBillingPortal = useCallback(async () => {
    if (!organizationId || !billingReferenceId) {
      toast.error(t('settings.billing.errors.noOrganization'));

      return;
    }

    if (isOpeningPortal) {
      return;
    }

    setIsOpeningPortal(true);
    try {
      const result = await billingPortalMutation.mutateAsync({
        locale: getStripeLocale(i18n.language),
        referenceId: billingReferenceId,
        returnUrl: `${window.location.origin}/settings?tab=billing&billing=portal`,
        disableRedirect: false
      });

      const portalUrl = (result as { url?: string })?.url;
      if (portalUrl) {
        window.location.href = portalUrl;
      } else {
        setIsOpeningPortal(false);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setIsOpeningPortal(false);
    }
  }, [
    billingReferenceId,
    organizationId,
    billingPortalMutation,
    i18n.language,
    isOpeningPortal,
    t
  ]);

  const normalizedPlanId: BillingPlanId = subscriptionData.plan ?? 'starter';
  const normalizedStatusKey: SubscriptionInfo['status'] =
    subscriptionData.status === 'active' ||
    subscriptionData.status === 'trialing' ||
    subscriptionData.status === 'past_due' ||
    subscriptionData.status === 'canceled'
      ? subscriptionData.status
      : 'inactive';

  const subscriptionInfo: SubscriptionInfo | null =
    subscriptionData.subscription
      ? {
          id: subscriptionData.subscription.id ?? '',
          plan: normalizedPlanId,
          periodEnd: subscriptionData.subscription.periodEnd ?? '',
          status: normalizedStatusKey
        }
      : null;

  const data: SubscriptionInfo[] = subscriptionInfo ? [subscriptionInfo] : [];

  const statusMeta: Record<
    string,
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
            <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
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
        const status = info.getValue<string>();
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
        if (!periodEnd) return <span className="text-text-secondary">-</span>;

        return (
          <span className="text-text-primary">
            {formatDate(i18n.language, periodEnd)}
          </span>
        );
      }
    }
  ];

  const action: DataTableAction = {
    label: t('settings.billing.manageBilling'),
    onClick: handleOpenBillingPortal,
    icon: CreditCardIcon,
    loading: isOpeningPortal
  };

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
    isOpeningPortal,
    subscriptionStatus: subscriptionData.status,
    isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handleUpgrade,
    handleOpenBillingPortal
  };
}
