import type { QueryClient } from '@/lib/convex/live-state';
import { queryOptions as dashboardQueryOptions } from '../dashboard/query-options';
import { branchesKeys } from './keys';
import type { BranchListResponse, BranchResponse } from '../common/api-types';

export function setBranchFromResponse(
  queryClient: QueryClient,
  id: string,
  data: BranchResponse
): void {
  queryClient.setQueryData<BranchResponse>(branchesKeys.detail(id), data);
  queryClient.setQueriesData<BranchListResponse>(
    { queryKey: branchesKeys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === id ? (data as BranchListResponse['data'][number]) : item
        )
      };
    }
  );
}

export function setCreatedBranchFromResponse(
  queryClient: QueryClient,
  data: BranchResponse
): void {
  queryClient.setQueryData(branchesKeys.detail(data.id), data);
  void queryClient.invalidateQueries({ queryKey: branchesKeys.lists() });
}

export function onSettledBranch(queryClient: QueryClient, id?: string): void {
  void queryClient.invalidateQueries({ queryKey: branchesKeys.lists() });
  if (id) {
    void queryClient.invalidateQueries({ queryKey: branchesKeys.detail(id) });
  }
  void queryClient.fetchQuery({
    ...dashboardQueryOptions.stockOverview(),
    staleTime: 0
  });
}
