import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type BranchResponse = FunctionReturnType<typeof api.branches.get>;

export type BranchListResponse = FunctionReturnType<
  typeof api.branches.listPage
>;
export type BranchListItem = BranchListResponse['data'][number];

export type BranchCollectionResponse = FunctionReturnType<
  typeof api.branches.list
>;
export type BranchCollectionItem = BranchCollectionResponse[number];

export type CreateBranchRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.branches.create>
>;
export type CreateBranchResponse = FunctionReturnType<
  typeof api.branches.create
>;
export type UpdateBranchRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.branches.update>>,
  'branchId'
>;
export type UpdateBranchResponse = FunctionReturnType<
  typeof api.branches.update
>;
export type DeleteBranchResponse = FunctionReturnType<
  typeof api.branches.remove
>;

export type GetBranchesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.branches.listPage>
>;
export type GetBranchCollectionQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.branches.list>
>;
export type BranchSortBy = NonNullable<GetBranchesQueryParams['sortBy']>;

export interface BranchesQueryOptions {
  enabled?: boolean;
}
