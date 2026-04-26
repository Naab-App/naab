import { api as convexApi } from '@/lib/convex/api';
import type { GetSavedFiltersQueryParams } from '@/lib/convex/data/saved-filters/types';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  list: makeConvexQuery<
    typeof convexApi.savedFilters.list,
    GetSavedFiltersQueryParams
  >(convexApi.savedFilters.list),

  detail: makeConvexIdQuery(
    convexApi.savedFilters.get,
    'filterId',
    'savedFilters'
  )
};

export const toSavedFilterListRequestArgs = queries.list.args;
export const toSavedFilterRequestArgs = queries.detail.args;
