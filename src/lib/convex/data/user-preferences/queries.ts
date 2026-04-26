import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  current: makeConvexQuery(convexApi.userPreferences.getMy)
};

export const toUserPreferencesRequestArgs = queries.current.args;
