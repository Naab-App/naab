import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  backendVersion: makeConvexQuery(convexApi.settings.getBackendVersion)
};
