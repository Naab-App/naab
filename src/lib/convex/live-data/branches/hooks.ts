import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery, useQueryClient } from '@/lib/convex/live-state';
import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  onSettledBranch,
  setBranchFromResponse,
  setCreatedBranchFromResponse
} from './cache-utils';

import { keys } from './keys';
import { functions, toConvexBranchListArgs } from './requests';
import type {
  BranchListResponse,
  BranchResponse,
  BranchesQueryOptions,
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '../common/api-types';

function syncBranchListCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  params: GetBranchesQueryParams | undefined,
  response: BranchListResponse
) {
  queryClient.setQueryData(keys.list(params), response);

  for (const branch of response.data) {
    queryClient.setQueryData(keys.detail(branch.id), branch);
  }
}

function syncBranchDetailCache(
  queryClient: ReturnType<typeof useQueryClient>,
  branchId: string,
  branch: BranchResponse
) {
  queryClient.setQueryData(keys.detail(branchId), branch);
}

function resolveBranchesEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: BranchesQueryOptions<
      Awaited<ReturnType<typeof functions.getBranches>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { placeholderData, enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const liveBranches = useConvexQuery(
      convexApi.branches.listPage,
      isEnabled ? toConvexBranchListArgs(params) : 'skip'
    );

    useEffect(() => {
      if (!liveBranches) {
        return;
      }

      syncBranchListCaches(
        queryClient,
        params,
        liveBranches as BranchListResponse
      );
    }, [liveBranches, params, queryClient]);

    const query = useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getBranches(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: isEnabled,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });

    return query;
  },

  useGetBranch: (
    branchId: string,
    options?: BranchesQueryOptions<
      Awaited<ReturnType<typeof functions.getBranch>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled =
      !!branchId && resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const liveBranch = useConvexQuery(
      convexApi.branches.get,
      isEnabled ? { branchId } : 'skip'
    );

    useEffect(() => {
      if (!liveBranch || !branchId) {
        return;
      }

      syncBranchDetailCache(
        queryClient,
        branchId,
        liveBranch as BranchResponse
      );
    }, [branchId, liveBranch, queryClient]);

    const query = useQuery({
      queryKey: keys.detail(branchId),
      queryFn: () => functions.getBranch(branchId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: isEnabled,
      ...queryOptions
    });

    return query;
  },

  useCreateBranch: (
    options?: MutationCallbacks<CreateBranchResponse, CreateBranchRequest, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createBranch,
      onSuccess: (data, variables) => {
        setCreatedBranchFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  },

  useUpdateBranch: (
    options?: MutationCallbacks<
      UpdateBranchResponse,
      { branchId: string; body: UpdateBranchRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      branchId: string;
      body: UpdateBranchRequest;
    }

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ branchId, body }: Variables) =>
        functions.updateBranch(branchId, body),
      onSuccess: (data, variables) => {
        setBranchFromResponse(queryClient, variables.branchId, data);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  },

  useDeleteBranch: (options?: MutationCallbacks<void, string, void>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (branchId: string) => {
        await functions.deleteBranch(branchId);
      },
      onSettled: (data, error, branchId) => {
        onSettledBranch(queryClient, branchId);
        options?.onSettled?.(data, error, branchId, undefined);
      },
      onSuccess: (data, branchId) => {
        options?.onSuccess?.(data, branchId, undefined);
      },
      onError: (error, branchId) => {
        options?.onError?.(error, branchId, undefined);
      }
    });
  }
};

export const branches = hooks;
