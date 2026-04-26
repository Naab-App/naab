import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  stats: makeConvexQuery(convexApi.dashboard.getSalesStats)
};

export const toSalesStatsRequestArgs = queries.stats.args;
