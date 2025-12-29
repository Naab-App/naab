import { useCallback, useState } from 'react';

import type { DataTableAction } from '@/@types/common/data-table';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { clinics } from '@/api/clinics';
import { subscriptions } from '@/api/subscriptions';
import {
  CreditCardIcon,
  DotsThreeIcon,
  ReceiptIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useSubscription } from '@/hooks/common/use-subscription';

export type BillingHook = ReturnType<typeof useBilling>;

const AVAILABLE_PLANS: BillingPlan[] = [
  {
    id: 'starter',
    nameKey: 'settings.billing.plans.starter.name',
    descriptionKey: 'settings.billing.plans.starter.description',
    price: 99,
    priceAnnual: 79,
    branchesLimit: 1,
    dentistsLimit: 3,
    patientsLimit: 100,
    isCurrent: false
  },
  {
    id: 'professional',
    nameKey: 'settings.billing.plans.professional.name',
    descriptionKey: 'settings.billing.plans.professional.description',
    price: 199,
    priceAnnual: 159,
    branchesLimit: 3,
    dentistsLimit: 10,
    patientsLimit: 1000,
    isCurrent: false
  },
  {
    id: 'enterprise',
    nameKey: 'settings.billing.plans.enterprise.name',
    descriptionKey: 'settings.billing.plans.enterprise.description',
    price: 399,
    priceAnnual: 319,
    branchesLimit: -1,
    dentistsLimit: -1,
    patientsLimit: -1,
    isCurrent: false
  }
];

interface SubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string;
  status: string;
}

function formatDate(dateString: string, language: string): string {
  const date = new Date(dateString);
  return format(date, 'MMM d, yyyy', { locale: language === 'ar' ? ar : enUS });
}

function SubscriptionActionsCell(props: {
  subscription: SubscriptionInfo;
  onManage: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="equal" className="size-8">
          <DotsThreeIcon className="size-5 text-text-secondary" weight="bold" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 p-1">
        <button
          type="button"
          className="flex items-center gap-x-2 w-full px-3 py-2 text-sm text-text-primary hover:bg-background-surface rounded-md transition-colors"
          onClick={props.onManage}
        >
          <CreditCardIcon className="size-4" />
          {t('settings.billing.history.actions.manage')}
        </button>
      </PopoverContent>
    </Popover>
  );
}

export function useBilling() {
  const { t, i18n } = useTranslation();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = subscriptions.useUpgradeSubscription();
  const billingPortalMutation = subscriptions.useCreateBillingPortal();
  const currentPlanId = subscriptionData.plan;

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

      if (planId === currentPlanId) {
        return;
      }

      setIsUpgrading(true);
      try {
        const result = await upgradeMutation.mutateAsync({
          plan: planId,
          referenceId: organizationId,
          successUrl: `${window.location.origin}/dashboard?subscription=success`,
          cancelUrl: `${window.location.origin}/dashboard?subscription=cancelled`,
          disableRedirect: false as unknown as string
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
    [organizationId, currentPlanId, upgradeMutation, t]
  );

  const handleOpenBillingPortal = useCallback(async () => {
    if (!organizationId) {
      toast.error(t('settings.billing.errors.noOrganization'));
      return;
    }

    setIsOpeningPortal(true);
    try {
      const result = await billingPortalMutation.mutateAsync({
        referenceId: organizationId,
        returnUrl: `${window.location.origin}/settings`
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
  }, [organizationId, billingPortalMutation, t]);

  const subscriptionInfo: SubscriptionInfo | null =
    subscriptionData.subscription
      ? {
          id: subscriptionData.subscription.id ?? '',
          plan:
            (subscriptionData.subscription.plan as BillingPlanId) ?? 'starter',
          periodEnd: subscriptionData.subscription.periodEnd ?? '',
          status: subscriptionData.subscription.status ?? 'incomplete'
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
        <SubscriptionActionsCell
          subscription={subscriptionInfo!}
          onManage={handleOpenBillingPortal}
        />
      ),
      meta: {
        align: 'right' as const
      }
    }
  ];

  const action: DataTableAction = {
    label: t('settings.billing.manageBilling'),
    onClick: handleOpenBillingPortal,
    icon: CreditCardIcon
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
    isTrialing: subscriptionData.isTrialing,
    trialDaysRemaining: subscriptionData.trialDaysRemaining,
    cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
    handleUpgrade,
    handleOpenBillingPortal
  };
}
