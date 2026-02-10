import { useMemo } from 'react';

import { CoinsIcon, ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import type { KpiCardProps } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { usePermissions } from '@/hooks/common';
import { formatCurrency } from '@/utils/common';

export function useKpiCardsSection() {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const statsQuery = api.dashboard.hooks.useGetDashboardStats();
  const stats = statsQuery.data;
  const patientCountQuery = api.dashboard.hooks.useGetDentistPatientCount(
    permissions.dentistId
  );
  const patientCount = patientCountQuery.data ?? 0;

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
          titleKey: 'dashboard.kpiCards.myPatients.title',
          descriptionKey: 'dashboard.kpiCards.myPatients.description',
          value: '0',
          icon: UsersIcon,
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
        titleKey: 'dashboard.kpiCards.myPatients.title',
        descriptionKey: 'dashboard.kpiCards.myPatients.description',
        value: patientCount.toLocaleString(),
        icon: UsersIcon,
        change: {
          value: patientCount.toString(),
          type: 'increase'
        }
      }
    ];
  }, [stats, patientCount]);

  return {
    kpiCards,
    isLoading: statsQuery.isLoading,
    t
  };
}
