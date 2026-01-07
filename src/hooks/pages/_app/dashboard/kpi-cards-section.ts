import {
  CurrencyCircleDollarIcon,
  ListChecksIcon,
  UserPlusIcon
} from '@phosphor-icons/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { dashboard } from '@/api/dashboard';
import type { KpiCardProps } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';

function formatCurrency(amount: number): string {
  return `₪${(amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPercent(percent: number): string {
  const sign = percent >= 0 ? '+' : '';
  return `${sign}${percent}%`;
}

export function useKpiCardsSection() {
  const { t } = useTranslation();
  const statsQuery = dashboard.useGetDashboardStats();
  const stats = statsQuery.data;

  const kpiCards = useMemo<Array<Omit<KpiCardProps, 'title' | 'description'> & { titleKey: string; descriptionKey: string }>>(() => {
    if (!stats) {
      return [
        {
          titleKey: 'dashboard.kpiCards.newPatients.title',
          descriptionKey: 'dashboard.kpiCards.newPatients.description',
          value: '0',
          icon: UserPlusIcon,
          change: { value: '0%', type: 'increase' as const }
        },
        {
          titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
          descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
          value: '₪0.00',
          icon: CurrencyCircleDollarIcon,
          change: { value: '0', type: 'increase' as const }
        },
        {
          titleKey: 'dashboard.kpiCards.activeTreatmentPlans.title',
          descriptionKey: 'dashboard.kpiCards.activeTreatmentPlans.description',
          value: '0',
          icon: ListChecksIcon,
          change: { value: '0', type: 'increase' as const }
        }
      ];
    }

    return [
      {
        titleKey: 'dashboard.kpiCards.newPatients.title',
        descriptionKey: 'dashboard.kpiCards.newPatients.description',
        value: stats.newPatients.count.toLocaleString(),
        icon: UserPlusIcon,
        change: {
          value: formatPercent(stats.newPatients.changePercent),
          type: stats.newPatients.changePercent >= 0 ? 'increase' : 'decrease'
        }
      },
      {
        titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
        descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
        value: formatCurrency(stats.outstandingInvoices.total),
        icon: CurrencyCircleDollarIcon,
        change: {
          value: stats.outstandingInvoices.count.toString(),
          type: stats.outstandingInvoices.count > 0 ? 'decrease' : 'increase'
        }
      },
      {
        titleKey: 'dashboard.kpiCards.activeTreatmentPlans.title',
        descriptionKey: 'dashboard.kpiCards.activeTreatmentPlans.description',
        value: stats.activeTreatmentPlans.count.toLocaleString(),
        icon: ListChecksIcon,
        change: {
          value: stats.activeTreatmentPlans.count.toString(),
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
