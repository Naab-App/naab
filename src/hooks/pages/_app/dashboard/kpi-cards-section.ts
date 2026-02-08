import { useMemo } from 'react';

import { api } from '@/api';
import {
  CoinsIcon,
  ListChecksIcon,
  ReceiptIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { KpiCardProps } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { formatCurrency } from '@/utils/common';

export function useKpiCardsSection() {
  const { t } = useTranslation();
  const statsQuery = api.dashboard.hooks.useGetDashboardStats();
  const stats = statsQuery.data;

  const kpiCards = useMemo<
    Array<
      Omit<KpiCardProps, 'title' | 'description'> & {
        titleKey: string;
        descriptionKey: string;
      }
    >
  >(() => {
    if (!stats) {
      return [
        {
          titleKey: 'dashboard.kpiCards.revenue.title',
          descriptionKey: 'dashboard.kpiCards.revenue.description',
          value: '₪0.00',
          icon: CoinsIcon,
          change: { value: '0', type: 'increase' as const }
        },
        {
          titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
          descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
          value: '₪0.00',
          icon: ReceiptIcon,
          change: { value: '0', type: 'increase' as const }
        },
        {
          titleKey: 'dashboard.kpiCards.activeVisits.title',
          descriptionKey: 'dashboard.kpiCards.activeVisits.description',
          value: '0',
          icon: ListChecksIcon,
          change: { value: '0', type: 'increase' as const }
        }
      ];
    }

    return [
      {
        titleKey: 'dashboard.kpiCards.revenue.title',
        descriptionKey: 'dashboard.kpiCards.revenue.description',
        value: formatCurrency(stats.revenue.total),
        icon: CoinsIcon,
        change: {
          value: stats.revenue.paymentsCount.toString(),
          type: 'increase'
        }
      },
      {
        titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
        descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
        value: formatCurrency(stats.outstandingInvoices.total),
        icon: ReceiptIcon,
        change: {
          value: stats.outstandingInvoices.count.toString(),
          type: stats.outstandingInvoices.count > 0 ? 'decrease' : 'increase'
        }
      },
      {
        titleKey: 'dashboard.kpiCards.activeVisits.title',
        descriptionKey: 'dashboard.kpiCards.activeVisits.description',
        value: stats.activeVisits.count.toLocaleString(),
        icon: ListChecksIcon,
        change: {
          value: stats.activeVisits.count.toString(),
          type: 'increase'
        }
      }
    ];
  }, [stats]);

  return {
    kpiCards,
    isLoading: statsQuery.isLoading,
    t
  };
}
