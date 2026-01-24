import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { branchesKeys } from './keys';
import { getBranchFn, getBranchesFn } from './requests';
import type { GetBranchesQueryParams } from './types';

export function branchesListQueryOptions(params?: GetBranchesQueryParams) {
  return queryOptions({
    queryKey: branchesKeys.list(params),
    queryFn: () => getBranchesFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function branchDetailQueryOptions(branchId: string) {
  return queryOptions({
    queryKey: branchesKeys.detail(branchId),
    queryFn: () => getBranchFn(branchId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}
