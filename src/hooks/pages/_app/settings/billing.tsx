import { useCallback, useEffect, useState } from 'react';

import type { DataTableAction } from '@/@types/common/data-table';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { clinics } from '@/api/clinics';
import { onSettledSubscription, subscriptions } from '@/api/subscriptions';
import { CreditCardIcon, ReceiptIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { SubscriptionActionsCell } from '@/components/pages/_app/settings/tab-billing/subscription-actions-cell';
import { AVAILABLE_PLANS } from '@/constants/pages/_app/settings/billing';
import { useSubscription } from '@/hooks/common/use-subscription';
import { formatDate, getStripeLocale } from '@/utils/common';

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
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = subscriptions.useUpgradeSubscription();
  const billingPortalMutation = subscriptions.useCreateBillingPortal();
  const currentPlanId = subscriptionData.plan;
  const isTrialing = subscriptionData.isTrialing;
  const isActive = subscriptionData.isActive;
  const stripeSubscriptionId =
    subscriptionData.subscription?.stripeSubscriptionId;

  useEffect(() => {
    // Check URL params for billing portal return
    const urlParams = new URLSearchParams(window.location.search);
    const billingParam = urlParams.get('billing');
    
    if (billingParam !== 'portal') {
      return;
    }

    onSettledSubscription(queryClient);

    navigate({
      to: '/settings',
      search: { tab: search.tab },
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

      if (isUpgrading) {
        return;
      }

      if (planId === currentPlanId) {
        return;
      }

      // If user has an existing subscription (trialing or active), we must pass subscriptionId
      // to avoid creating a duplicate subscription
      const hasExistingSubscription = isTrialing || isActive;

      setIsUpgrading(true);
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
          setIsUpgrading(false);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : t('settings.billing.errors.upgradeFailed');
        toast.error(errorMessage);
        setIsUpgrading(false);
      }
    },
    [
      organizationId,
      currentPlanId,
      isUpgrading,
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
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              {t(`settings.billing.plans.${planId}.name`)}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('settings.billing.history.columns.status'),
      cell: (info) => {
        const status = info.getValue<string>();
        const statusColors: Record<string, string> = {
          active: 'bg-success/10 text-success',
          trialing: 'bg-warning/10 text-warning',
          past_due: 'bg-error/10 text-error',
          canceled: 'bg-text-secondary/10 text-text-secondary'
        };
        const colorClass =
          statusColors[status] ?? 'bg-text-secondary/10 text-text-secondary';
        return (
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${colorClass}`}
          >
            {t(`settings.billing.status.${status}` as never)}
          </span>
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
            {formatDate(periodEnd, i18n.language)}
          </span>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      cell: () => (
        <SubscriptionActionsCell onManage={handleOpenBillingPortal} />
      ),
      meta: {
        align: 'right' as const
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
    entriesLabel: t('settings.billing.history.subscriptions'),
    entriesIcon: ReceiptIcon,
    previousLabel: t('settings.billing.history.previous'),
    nextLabel: t('settings.billing.history.next'),
    documentsLabel: t('settings.billing.history.subscriptions'),
    documentsSingularLabel: t('settings.billing.history.subscription'),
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
    isUpgrading,
    isOpeningPortal,
    subscriptionStatus: subscriptionData.status,
    isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handleUpgrade,
    handleOpenBillingPortal
  };
}
