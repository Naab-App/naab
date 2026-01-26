import type { QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from './keys';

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

/**
 * Invalidates all sales-related dashboard stats.
 * Use this for mutations that affect financial metrics (invoices, payments, etc.)
 */
export function invalidateSalesRelatedStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });
}

/**
 * Invalidates all appointment-related dashboard stats.
 * Use this for mutations that affect appointment/visitor metrics.
 */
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
