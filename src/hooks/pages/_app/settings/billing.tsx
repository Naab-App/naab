import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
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
import { AVAILABLE_PLANS } from '@/constants/pages/_app/settings/billing';
import { useSubscription } from '@/hooks/common/use-subscription';
import { formatDate } from '@/utils/common/date-format';
import { getStripeLocale } from '@/utils/common/stripe-locale';

export type BillingHook = ReturnType<typeof useBilling>;

interface SubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string;
  status: string;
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
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = api.subscriptions.hooks.useUpgradeSubscription();
  const billingPortalMutation =
    api.subscriptions.hooks.useCreateBillingPortal();
  const currentPlanId = subscriptionData.plan;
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

  const plans: BillingPlan[] = AVAILABLE_PLANS.map((plan) => ({
    ...plan,
    isCurrent: plan.id === currentPlanId
  }));

  const currentPlan = plans.find((p) => p.isCurrent) ?? null;

  const handleUpgrade = useCallback(
    async (planId: BillingPlanId) => {
      if (!organizationId) {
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
          referenceId: organizationId,
          successUrl: `${window.location.origin}/dashboard?subscription=success`,
          cancelUrl: `${window.location.origin}/dashboard?subscription=cancelled`,
          disableRedirect: 'false',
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
        const errorMessage =
          error instanceof Error
            ? error.message
            : t('settings.billing.errors.upgradeFailed');
        toast.error(errorMessage);
        setUpgradingPlanId(null);
      }
    },
    [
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
    if (!organizationId) {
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
        referenceId: organizationId,
        returnUrl: `${window.location.origin}/settings?tab=billing&billing=portal`
      });

      const portalUrl = (result as { url?: string })?.url;
      if (portalUrl) {
        window.location.href = portalUrl;
      } else {
        setIsOpeningPortal(false);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t('settings.billing.errors.portalFailed');
      toast.error(errorMessage);
      setIsOpeningPortal(false);
    }
  }, [
    organizationId,
    billingPortalMutation,
    i18n.language,
    isOpeningPortal,
    t
  ]);

  const normalizedPlanId: BillingPlanId = subscriptionData.plan ?? 'starter';
  const normalizedStatusKey =
    subscriptionData.status &&
    subscriptionData.status in
      { active: true, trialing: true, past_due: true, canceled: true }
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
      enableSorting: false,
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
      enableSorting: false,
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
      enableSorting: false,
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
    documentsKey: 'settings.billing.history.subscriptions',
    emptyTitle: t('settings.billing.history.emptyTitle'),
    emptyDescription: t('settings.billing.history.emptyDescription'),
    emptyIcon: ReceiptIcon
  };

  return {
    plans,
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
