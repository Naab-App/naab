import { useQuery } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { CashFlowPeriod, DashboardQueryOptions } from './types';

export const hooks = {
  useGetDashboardStats: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getDashboardStats>>
    >
  ) => {
    return useQuery({
      queryKey: keys.stats(),
      queryFn: () => functions.getDashboardStats(),
      ...options
    });
  },
  useGetPopularTreatments: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getPopularTreatments>>
    >
  ) => {
    return useQuery({
      queryKey: keys.popularTreatments(),
      queryFn: () => functions.getPopularTreatments(),
      ...options
    });
  },
  useGetVisitorStats: (
    days: number = 90,
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getVisitorStats>>
    >
  ) => {
    return useQuery({
      queryKey: keys.visitorStats(days),
      queryFn: () => functions.getVisitorStats(days),
      ...options
    });
  },
  useGetCashFlow: (
    period: CashFlowPeriod = 'weekly',
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getCashFlow>>
    >
  ) => {
    return useQuery({
      queryKey: keys.cashFlow(period),
      queryFn: () => functions.getCashFlow(period),
      ...options
    });
  },
  useGetSalesStats: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getSalesStats>>
    >
  ) => {
    return useQuery({
      queryKey: keys.salesStats(),
      queryFn: () => functions.getSalesStats(),
      ...options
    });
  },
  useGetStockOverview: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getStockOverview>>
    >
  ) => {
    return useQuery({
      queryKey: keys.stockOverview(),
      queryFn: () => functions.getStockOverview(),
      ...options
    });
  },
  useGetDentistPatientCount: (
    dentistId: string | null,
    options?: DashboardQueryOptions<number>
  ) => {
    return useQuery({
      queryKey: keys.dentistPatients(dentistId ?? ''),
      queryFn: () => {
        if (!dentistId) {
          return Promise.resolve(0);
        }

        return functions.getDentistPatientCount(dentistId);
      },
      enabled: !!dentistId,
      ...options
    });
  }
};

export const dashboard = hooks;
