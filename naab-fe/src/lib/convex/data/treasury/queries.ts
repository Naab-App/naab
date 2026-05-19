import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  summary: makeConvexQuery(convexApi.treasury.getSummary)
};

