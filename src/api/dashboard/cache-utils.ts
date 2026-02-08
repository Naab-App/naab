import type { QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from './keys';
import type { DashboardInitResponse } from './types';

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
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });
}

export function invalidateAppointmentRelatedStats(
  queryClient: QueryClient
): void {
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
