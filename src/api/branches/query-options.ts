import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';
import type { GetBranchesQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetBranchesQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getBranches(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (branchId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(branchId),
      queryFn: () => functions.getBranch(branchId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const branchesListQueryOptions = queryOptions.list;
export const branchDetailQueryOptions = queryOptions.detail;
