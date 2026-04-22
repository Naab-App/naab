import type { QueryClient } from '@/lib/react-query-compat';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { queryOptions as dashboardQueryOptions } from '../dashboard/query-options';
import { branchesKeys } from './keys';
import type {
  BranchListResponse,
  BranchResponse,
  CreateBranchRequest,
  UpdateBranchRequest
} from './types';

type BranchListItem = BranchListResponse['data'][number];

export type BranchOptimisticContext = OptimisticContext<
  BranchResponse,
  BranchListResponse
>;

const cacheUtils = createCacheUtils<
  BranchResponse,
  BranchListResponse,
  CreateBranchRequest,
  UpdateBranchRequest,
  BranchListItem
>({
  keys: {
    all: branchesKeys.all,
    lists: branchesKeys.lists,
    detail: branchesKeys.detail
  },
  createOptimisticItem: (newBranch) => ({
    id: crypto.randomUUID(),
    clinicId: '',
    organizationId: '',
    name: newBranch.name,
    code: newBranch.code,
    address: newBranch.address ?? null,
    phone: newBranch.phone ?? null,
    email: newBranch.email ?? null,
    city: newBranch.city ?? null,
    state: newBranch.state ?? null,
    postalCode: newBranch.postalCode ?? null,
    country: newBranch.country ?? null,
    isMain: newBranch.isMain ?? false,
    isActive: newBranch.isActive ?? true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })
});

export const onMutateCreateBranch = cacheUtils.onMutateCreate;
export const onMutateUpdateBranch = cacheUtils.onMutateUpdate;
export const onErrorBranch = cacheUtils.onError;
export const setCreatedBranchFromResponse = cacheUtils.setCreatedFromResponse;
export const setBranchFromResponse = cacheUtils.setUpdatedFromResponse;

export function onSettledBranch(queryClient: QueryClient, id?: string): void {
  queryClient.invalidateQueries({ queryKey: branchesKeys.lists() });
  if (id) {
    queryClient.invalidateQueries({ queryKey: branchesKeys.detail(id) });
  }
  void queryClient.fetchQuery({
    ...dashboardQueryOptions.stockOverview(),
    staleTime: 0
  });
}
