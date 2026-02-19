import type { QueryClient } from '@tanstack/react-query';
import { dashboardKeys } from './keys';
import type {
  DashboardInitResponse,
  DashboardStatsResponse,
  SalesStatsResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export function invalidateDashboardStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
}

export function invalidatePopularTreatments(queryClient: QueryClient): void {
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
}

export function invalidateVisitorStats(
  queryClient: QueryClient,
  days?: number
): void {
  if (days !== undefined) {
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.visitorStats(days)
    });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'visitor-stats']
    });
  }
}

export function invalidateCashFlow(
  queryClient: QueryClient,
  period?: 'weekly' | 'monthly'
): void {
  if (period !== undefined) {
    queryClient.invalidateQueries({ queryKey: dashboardKeys.cashFlow(period) });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'cash-flow']
    });
  }
}

export function invalidateAllDashboard(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
}

export function invalidateSalesStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
}

export function invalidateSalesRelatedStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });
}

export function invalidateVisitRelatedStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
}

export function seedDashboardCaches(
  queryClient: QueryClient,
  data: DashboardInitResponse
): void {
  queryClient.setQueryData(dashboardKeys.stats(), data.stats);
  queryClient.setQueryData(dashboardKeys.cashFlow('weekly'), data.cashFlow);
  queryClient.setQueryData(
    dashboardKeys.popularTreatments(),
    data.popularTreatments
  );
}

export function invalidateDashboardInit(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
}

export function invalidateDentistPatients(
  queryClient: QueryClient,
  dentistId?: string
): void {
  if (dentistId) {
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.dentistPatients(dentistId)
    });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'dentist-patients']
    });
  }
}

export function optimisticallyAdjustDentistPatientCount(
  queryClient: QueryClient,
  dentistId: string,
  adjustment: number
): number | undefined {
  const key = dashboardKeys.dentistPatients(dentistId);
  const previous = queryClient.getQueryData<number>(key);
  if (previous !== undefined) {
    queryClient.setQueryData(key, Math.max(0, previous + adjustment));
  }

  return previous;
}

export function restoreDentistPatientCount(
  queryClient: QueryClient,
  dentistId: string,
  previousCount: number | undefined
): void {
  if (previousCount !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.dentistPatients(dentistId),
      previousCount
    );
  }
}

export async function optimisticallyAdjustSalesStats(
  queryClient: QueryClient,
  dentistShareAmount: number,
  fullPaymentAmount?: number
): Promise<SalesStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.salesStats() });

  const previous = queryClient.getQueryData<SalesStatsResponse>(
    dashboardKeys.salesStats()
  );

  if (previous) {
    const currentSales = parseNumeric(previous.totalSales);
    const currentUnpaid = parseNumeric(previous.totalUnpaid);
    const unpaidDeduction = fullPaymentAmount ?? dentistShareAmount;
    const newUnpaid = Math.max(0, currentUnpaid - unpaidDeduction);

    queryClient.setQueryData<SalesStatsResponse>(dashboardKeys.salesStats(), {
      ...previous,
      totalSales: (currentSales + dentistShareAmount).toFixed(2),
      totalPayments: previous.totalPayments + 1,
      totalUnpaid: newUnpaid.toFixed(2)
    });
  }

  return previous;
}

export function restoreSalesStats(
  queryClient: QueryClient,
  previous: SalesStatsResponse | undefined
): void {
  if (previous !== undefined) {
    queryClient.setQueryData(dashboardKeys.salesStats(), previous);
  }
}

export async function optimisticallyAdjustDashboardStats(
  queryClient: QueryClient,
  dentistShareAmount: number,
  fullPaymentAmount?: number
): Promise<DashboardStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });

  const previous = queryClient.getQueryData<DashboardStatsResponse>(
    dashboardKeys.stats()
  );

  if (previous) {
    const currentRevenue = parseNumeric(previous.revenue.total);
    const currentOutstanding = parseNumeric(previous.outstandingInvoices.total);
    const outstandingDeduction = fullPaymentAmount ?? dentistShareAmount;

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previous,
      revenue: {
        ...previous.revenue,
        total: (currentRevenue + dentistShareAmount).toFixed(2),
        paymentsCount: previous.revenue.paymentsCount + 1
      },
      outstandingInvoices: {
        ...previous.outstandingInvoices,
        total: Math.max(0, currentOutstanding - outstandingDeduction).toFixed(2)
      }
    });
  }

  return previous;
}

export function restoreDashboardStats(
  queryClient: QueryClient,
  previous: DashboardStatsResponse | undefined
): void {
  if (previous !== undefined) {
    queryClient.setQueryData(dashboardKeys.stats(), previous);
  }
}
