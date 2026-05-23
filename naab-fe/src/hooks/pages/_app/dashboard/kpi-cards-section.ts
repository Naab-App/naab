import { useMemo } from 'react';
import {
  hooks as dashboardHooks,
  mapConvexKpiToDashboardStats
} from '@/lib/convex/data/dashboard';
import type { DashboardStatsResponse } from '@/lib/convex/data/dashboard/types';
import { CoinsIcon, ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { formatCurrency } from '@/utils/common/currency';

const EMPTY_CHANGE = { value: '0', type: 'increase' as const };

function buildKpiCards(stats?: DashboardStatsResponse): KpiCardData[] {
  const patientCount = stats?.myPatients.count ?? 0;
  const outstandingCount = stats?.outstandingInvoices.count ?? 0;

  return [
    {
      titleKey: 'dashboard.kpiCards.revenue.title',
      descriptionKey: 'dashboard.kpiCards.revenue.description',
      value: formatCurrency(stats?.revenue.total ?? 0),
      icon: CoinsIcon,
      change: stats
        ? { value: stats.revenue.paymentsCount.toString(), type: 'increase' }
        : EMPTY_CHANGE
    },
    {
      titleKey: 'dashboard.kpiCards.outstandingInvoices.title',
      descriptionKey: 'dashboard.kpiCards.outstandingInvoices.description',
      value: formatCurrency(stats?.outstandingInvoices.total ?? 0),
      icon: ReceiptIcon,
      change: stats
        ? {
            value: outstandingCount.toString(),
            type: outstandingCount > 0 ? 'decrease' : 'increase'
          }
        : EMPTY_CHANGE
    },
    {
      titleKey: 'dashboard.kpiCards.myPatients.title',
      descriptionKey: 'dashboard.kpiCards.myPatients.description',
      value: stats ? patientCount.toLocaleString() : '0',
      icon: UsersIcon,
      change: stats
        ? { value: patientCount.toString(), type: 'increase' }
        : EMPTY_CHANGE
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
