import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  config: makeConvexQuery(convexApi.uploads.getConfig)
};

export const toUploadConfigRequestArgs = queries.config.args;
