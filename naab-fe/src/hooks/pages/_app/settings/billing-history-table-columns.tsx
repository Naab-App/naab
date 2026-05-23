import type { ReactNode } from 'react';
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
import { formatDate } from '@/utils/common/date-format';

interface I18nLike {
  language: string;
}

export interface BillingHistorySubscriptionInfo {
  id: string;
  plan: BillingPlanId;
  periodEnd: string | null;
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive';
}

const BILLING_STATUS_META: Record<
  BillingHistorySubscriptionInfo['status'],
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

interface BuildBillingHistoryColumnsOptions {
  t: TFunction;
  i18n: I18nLike;
}

export function buildBillingHistoryColumns(
  options: BuildBillingHistoryColumnsOptions
): ColumnDef<BillingHistorySubscriptionInfo>[] {
  const { t, i18n } = options;

  return [
    {
      accessorKey: 'plan',
      header: t('settings.billing.history.columns.plan'),
      meta: {
        filterType: 'enum',
        filterOptions: (['starter', 'professional', 'enterprise'] as const).map(
          (planId) => ({
            label: t(`settings.billing.plans.${planId}.name`),
            value: planId
          })
        )
      },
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
      meta: {
        filterType: 'enum',
        filterOptions: (
          ['active', 'trialing', 'past_due', 'canceled', 'inactive'] as const
        ).map((value) => ({
          label: t(`settings.billing.status.${value}`),
          value
        }))
      },
      cell: (info) => {
        const status = info.getValue<BillingHistorySubscriptionInfo['status']>();
        const meta = BILLING_STATUS_META[status] ?? BILLING_STATUS_META.inactive;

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
      meta: { filterType: 'date' },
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
}
