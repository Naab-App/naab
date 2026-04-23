import type { ReactNode } from 'react';
import type { DataTableAction } from '@/@types/common/data-table';
import type { BillingPlanId } from '@/@types/pages/_app/settings';
import {
  CheckCircleIcon,
  ClockIcon,
  ProhibitIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import type { BadgeProps } from '@/components/ui/badge';
import { Badge } from '@/components/ui/badge';
import type { SubscriptionResultHook } from '@/hooks/common/subscription';
import { formatDate } from '@/utils/common/date-format';

interface I18nLike {
  language: string;
}

export interface SubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string | null;
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive';
}

interface BillingHistoryTablePropsHook {
  t: TFunction;
  i18n: I18nLike;
  subscriptionData: SubscriptionResultHook;
  isManagingSubscription: boolean;
  handleManageSubscription: () => void | Promise<void>;
}

export function useBillingHistoryTable(props:BillingHistoryTablePropsHook) {
  const {
    t,
    i18n,
    subscriptionData,
    isManagingSubscription,
    handleManageSubscription
  } = props;

  const normalizedPlanId = subscriptionData.plan ?? 'starter';
  const normalizedStatusKey: SubscriptionInfo['status'] =
    subscriptionData.status === 'active' ||
    subscriptionData.status === 'trialing' ||
    subscriptionData.status === 'past_due' ||
    subscriptionData.status === 'canceled'
      ? subscriptionData.status
      : 'inactive';

  const subscriptionInfo: SubscriptionInfo | null =
    subscriptionData.subscription && subscriptionData.plan
      ? {
          id: subscriptionData.subscription.id ?? subscriptionData.plan,
          plan: normalizedPlanId,
          periodEnd: subscriptionData.subscription.periodEnd,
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
        const periodEnd = info.getValue<string | null>();
        if (!periodEnd?.trim()) {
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
    columns,
    data,
    action,
    labels
  };
}
