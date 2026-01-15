import { useQuery } from '@tanstack/react-query';

import { dashboardKeys } from './keys';
import {
  getCashFlowFn,
  getDashboardStatsFn,
  getPopularTreatmentsFn,
  getSalesStatsFn,
  getVisitorStatsFn
} from './requests';
import type { CashFlowPeriod, DashboardQueryOptions } from './types';

export const dashboard = {
  useGetDashboardStats: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof getDashboardStatsFn>>
    >
  ) => {
    return useQuery({
      queryKey: dashboardKeys.stats(),
      queryFn: () => getDashboardStatsFn(),
      ...options
    });
  },
  useGetPopularTreatments: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof getPopularTreatmentsFn>>
    >
  ) => {
    return useQuery({
      queryKey: dashboardKeys.popularTreatments(),
      queryFn: () => getPopularTreatmentsFn(),
      ...options
    });
  },
  useGetVisitorStats: (
    days: number = 90,
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof getVisitorStatsFn>>
    >
  ) => {
    return useQuery({
      queryKey: dashboardKeys.visitorStats(days),
      queryFn: () => getVisitorStatsFn(days),
      ...options
    });
  },
  useGetCashFlow: (
    period: CashFlowPeriod = 'weekly',
    options?: DashboardQueryOptions<Awaited<ReturnType<typeof getCashFlowFn>>>
  ) => {
    return useQuery({
      queryKey: dashboardKeys.cashFlow(period),
      queryFn: () => getCashFlowFn(period),
      ...options
    });
  },
  useGetSalesStats: (
    options?: DashboardQueryOptions<Awaited<ReturnType<typeof getSalesStatsFn>>>
  ) => {
    return useQuery({
      queryKey: dashboardKeys.salesStats(),
      queryFn: () => getSalesStatsFn(),
      ...options
    });
  }
};
