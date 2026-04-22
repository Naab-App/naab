import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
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
