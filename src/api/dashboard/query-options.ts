import { queryOptions } from '@tanstack/react-query';

import { dashboardKeys } from './keys';
import {
  getCashFlowFn,
  getDashboardStatsFn,
  getPopularTreatmentsFn,
  getSalesStatsFn,
  getVisitorStatsFn
} from './requests';

export function dashboardStatsQueryOptions() {
  return queryOptions({
    queryKey: dashboardKeys.stats(),
    queryFn: () => getDashboardStatsFn()
  });
}

export function popularTreatmentsQueryOptions() {
  return queryOptions({
    queryKey: dashboardKeys.popularTreatments(),
    queryFn: () => getPopularTreatmentsFn()
  });
}

export function visitorStatsQueryOptions(days: number = 90) {
  return queryOptions({
    queryKey: dashboardKeys.visitorStats(days),
    queryFn: () => getVisitorStatsFn(days)
  });
}

export function cashFlowQueryOptions(period: 'weekly' | 'monthly' = 'weekly') {
  return queryOptions({
    queryKey: dashboardKeys.cashFlow(period),
    queryFn: () => getCashFlowFn(period)
  });
}

export function salesStatsQueryOptions() {
  return queryOptions({
    queryKey: dashboardKeys.salesStats(),
    queryFn: () => getSalesStatsFn()
  });
}
