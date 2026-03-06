import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type BranchListResponse =
  paths['/api/v1/branches']['get']['responses']['200']['content']['application/json'];

export type BranchResponse =
  paths['/api/v1/branches/{branchId}']['get']['responses']['200']['content']['application/json'];

export type CreateBranchRequest = NonNullable<
  paths['/api/v1/branches']['post']['requestBody']
>['content']['application/json'];
export type CreateBranchResponse =
  paths['/api/v1/branches']['post']['responses']['201']['content']['application/json'];

export type UpdateBranchRequest = NonNullable<
  paths['/api/v1/branches/{branchId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateBranchResponse =
  paths['/api/v1/branches/{branchId}']['patch']['responses']['200']['content']['application/json'];

export type BranchSortBy =
  | 'name'
  | 'phone'
  | 'address'
  | 'isActive'
  | 'createdAt';

export type GetBranchesQueryParams = Omit<
  NonNullable<paths['/api/v1/branches']['get']['parameters']['query']>,
  'isActive' | 'isMain' | 'sortBy' | 'sortOrder'
> & {
  isActive?: boolean;
  isMain?: boolean;
  search?: string;
  filter?: string;
  sortBy?: BranchSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type BranchesQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
