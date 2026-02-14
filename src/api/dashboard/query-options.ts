import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  init: () =>
    tanstackQueryOptions({
      queryKey: keys.init(),
      queryFn: () => functions.getDashboardInit(),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    }),
  stats: () =>
    tanstackQueryOptions({
      queryKey: keys.stats(),
      queryFn: () => functions.getDashboardStats(),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    }),
  popularTreatments: () =>
    tanstackQueryOptions({
      queryKey: keys.popularTreatments(),
      queryFn: () => functions.getPopularTreatments(),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  visitorStats: (days: number = 90) =>
    tanstackQueryOptions({
      queryKey: keys.visitorStats(days),
      queryFn: () => functions.getVisitorStats(days),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  cashFlow: (period: 'weekly' | 'monthly' = 'weekly') =>
    tanstackQueryOptions({
      queryKey: keys.cashFlow(period),
      queryFn: () => functions.getCashFlow(period),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    }),
  salesStats: () =>
    tanstackQueryOptions({
      queryKey: keys.salesStats(),
      queryFn: () => functions.getSalesStats(),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    }),
  stockOverview: () =>
    tanstackQueryOptions({
      queryKey: keys.stockOverview(),
      queryFn: () => functions.getStockOverview(),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  dentistPatientCount: (dentistId: string) =>
    tanstackQueryOptions({
      queryKey: keys.dentistPatients(dentistId),
      queryFn: () => functions.getDentistPatientCount(dentistId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const dashboardStatsQueryOptions = queryOptions.stats;
export const popularTreatmentsQueryOptions = queryOptions.popularTreatments;
export const visitorStatsQueryOptions = queryOptions.visitorStats;
export const cashFlowQueryOptions = queryOptions.cashFlow;
export const salesStatsQueryOptions = queryOptions.salesStats;
export const stockOverviewQueryOptions = queryOptions.stockOverview;
export const dentistPatientCountQueryOptions = queryOptions.dentistPatientCount;
