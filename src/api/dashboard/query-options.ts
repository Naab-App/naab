import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  init: () =>
    tanstackQueryOptions({
      queryKey: keys.init(),
      queryFn: () => functions.getDashboardInit()
    }),
  stats: () =>
    tanstackQueryOptions({
      queryKey: keys.stats(),
      queryFn: () => functions.getDashboardStats()
    }),
  popularTreatments: () =>
    tanstackQueryOptions({
      queryKey: keys.popularTreatments(),
      queryFn: () => functions.getPopularTreatments()
    }),
  visitorStats: (days: number = 90) =>
    tanstackQueryOptions({
      queryKey: keys.visitorStats(days),
      queryFn: () => functions.getVisitorStats(days)
    }),
  cashFlow: (period: 'weekly' | 'monthly' = 'weekly') =>
    tanstackQueryOptions({
      queryKey: keys.cashFlow(period),
      queryFn: () => functions.getCashFlow(period)
    }),
  salesStats: () =>
    tanstackQueryOptions({
      queryKey: keys.salesStats(),
      queryFn: () => functions.getSalesStats()
    }),
  stockOverview: () =>
    tanstackQueryOptions({
      queryKey: keys.stockOverview(),
      queryFn: () => functions.getStockOverview()
    })
};

export const dashboardStatsQueryOptions = queryOptions.stats;
export const popularTreatmentsQueryOptions = queryOptions.popularTreatments;
export const visitorStatsQueryOptions = queryOptions.visitorStats;
export const cashFlowQueryOptions = queryOptions.cashFlow;
export const salesStatsQueryOptions = queryOptions.salesStats;
export const stockOverviewQueryOptions = queryOptions.stockOverview;
