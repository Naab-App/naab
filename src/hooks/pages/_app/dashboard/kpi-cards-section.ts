import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { mapConvexKpiToDashboardStats } from '@/lib/convex/dashboard-mappers';
import { CoinsIcon, ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import type { KpiCardData } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { formatCurrency } from '@/utils/common/currency';

export function useKpiCardsSection() {
  const kpiRaw = useQuery(convexApi.dashboard.getKpiStats, {});
  const stats =
    kpiRaw !== undefined ? mapConvexKpiToDashboardStats(kpiRaw) : undefined;
  const patientCount = stats?.myPatients.count ?? 0;

  const kpiCards = useMemo<Array<KpiCardData>>(() => {
    if (!stats) {
      return [
        {
          titleKey: 'dashboard.kpiCards.revenue.title',
          descriptionKey: 'dashboard.kpiCards.revenue.description',
          value: formatCurrency(0),
          icon: CoinsIcon,
          change: { value: '0', type: 'increase' as const }
        },
        {
          titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
          descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
          value: formatCurrency(0),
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
    isLoading: kpiRaw === undefined
  };
}
