import { useMemo } from 'react';
import {
  type DashboardStatsResponse,
  hooks as dashboardHooks,
  mapConvexKpiToDashboardStats
} from '@/lib/convex/data/dashboard';
import { CoinsIcon, ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { formatCurrency } from '@/utils/common/currency';

function buildKpiCards(stats: DashboardStatsResponse | undefined): KpiCardData[] {
  const patientCount = stats?.myPatients.count ?? 0;
  const outstandingCount = stats?.outstandingInvoices.count ?? 0;

  return [
    {
      titleKey: 'dashboard.kpiCards.revenue.title',
      descriptionKey: 'dashboard.kpiCards.revenue.description',
      value: formatCurrency(stats?.revenue.total ?? 0),
      icon: CoinsIcon,
      change: {
        value: (stats?.revenue.paymentsCount ?? 0).toString(),
        type: 'increase'
      }
    },
    {
      titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
      descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
      value: formatCurrency(stats?.outstandingInvoices.total ?? 0),
      icon: ReceiptIcon,
      change: {
        value: outstandingCount.toString(),
        type: outstandingCount > 0 ? 'decrease' : 'increase'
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
}

export function useKpiCardsSection() {
  const kpiQuery = dashboardHooks.useGetDashboardKpiStats();
  const stats =
    kpiQuery.data !== undefined
      ? mapConvexKpiToDashboardStats(kpiQuery.data)
      : undefined;
  const kpiCards = useMemo(() => buildKpiCards(stats), [stats]);

  return { kpiCards };
}
