import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  kpiStats: makeConvexQuery(convexApi.dashboard.getKpiStats),

  popularTreatments: makeConvexQuery(convexApi.dashboard.getPopularTreatments),

  cashFlow: makeConvexQuery(convexApi.dashboard.getCashFlow),

  stockOverview: makeConvexQuery(
    convexApi.dashboard.getStockOverviewForActiveClinic
  ),

  todayVisits: makeConvexQuery(convexApi.dashboard.getTodayVisits),

  patients: makeConvexQuery(convexApi.dashboard.listPatients)
};

