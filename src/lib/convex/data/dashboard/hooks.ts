import { queries as dashboardQueries } from '@/lib/convex/data/dashboard/queries';
import type {
  DashboardQueryOptions,
  GetDashboardCashFlowQueryParams,
  GetDashboardPatientsQueryParams,
  GetDashboardStockOverviewQueryParams,
  GetDashboardTodayVisitsQueryParams
} from '@/lib/convex/data/dashboard/types';
import { GC_TIME } from '@/lib/convex/query-timing';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetDashboardKpiStats: (options?: DashboardQueryOptions) => {
    const query = useQuery({
      ...dashboardQueries.kpiStats(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDashboardPopularTreatments: (options?: DashboardQueryOptions) => {
    const query = useQuery({
      ...dashboardQueries.popularTreatments(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDashboardCashFlow: (
    params: GetDashboardCashFlowQueryParams,
    options?: DashboardQueryOptions
  ) => {
    const query = useQuery({
      ...dashboardQueries.cashFlow(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDashboardStockOverview: (
    params?: GetDashboardStockOverviewQueryParams,
    options?: DashboardQueryOptions
  ) => {
    const query = useQuery({
      ...dashboardQueries.stockOverview(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDashboardTodayVisits: (
    params: GetDashboardTodayVisitsQueryParams,
    options?: DashboardQueryOptions
  ) => {
    const query = useQuery({
      ...dashboardQueries.todayVisits(params, options?.enabled),
      gcTime: GC_TIME.LONG
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDashboardPatients: (
    params: GetDashboardPatientsQueryParams,
    options?: DashboardQueryOptions
  ) => {
    const query = useQuery({
      ...dashboardQueries.patients(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  }
};

export const dashboard = hooks;
