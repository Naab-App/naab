import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';
import type { FunctionArgs } from 'convex/server';

const branchListIds = {
  clinicId: 'clinics'
} as const;

export const branchListPageQuery = convexApi.branches.listPage;
export const branchCollectionQuery = convexApi.branches.list;

export const queries = {
  list: makeConvexQuery(convexApi.branches.listPage, {
    ids: branchListIds
  }),

  collection: makeConvexQuery(convexApi.branches.list, {
    ids: branchListIds
  }),

  detail: makeConvexQuery<typeof convexApi.branches.get, string>(
    convexApi.branches.get,
    {
      mapArgs: (branchId) =>
        ({
          branchId: branchId ?? ''
        }) as FunctionArgs<typeof convexApi.branches.get>
    }
  )
};

export const toBranchListRequestArgs = queries.list.args;
export const toBranchCollectionRequestArgs = queries.collection.args;
export const toBranchRequestArgs = queries.detail.args;
