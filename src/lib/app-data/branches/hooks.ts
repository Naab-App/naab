import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery, useQueryClient } from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  type BranchOptimisticContext,
  onErrorBranch,
  onMutateCreateBranch,
  onMutateUpdateBranch,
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
} from './types';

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
    options?: MutationCallbacks<
      CreateBranchResponse,
      CreateBranchRequest,
      BranchOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createBranch,
      onMutate: async (newBranch) => {
        const context = await onMutateCreateBranch(queryClient, newBranch);
        await options?.onMutate?.(newBranch);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorBranch(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId && data && setCreatedBranchFromResponse) {
          setCreatedBranchFromResponse(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateBranch: (
    options?: MutationCallbacks<
      UpdateBranchResponse,
      { branchId: string; body: UpdateBranchRequest },
      BranchOptimisticContext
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
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdateBranch(
          queryClient,
          variables.branchId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorBranch(queryClient, variables.branchId, context);
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setBranchFromResponse?.(queryClient, variables.branchId, data);
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteBranch: (
    options?: MutationCallbacks<void, string, BranchOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (branchId: string) => {
        await functions.deleteBranch(branchId);
      },
      onMutate: async (branchId) => {
        const context = await onMutateUpdateBranch(queryClient, branchId, {
          isActive: false
        });
        await options?.onMutate?.(branchId);

        return context;
      },
      onError: (error, branchId, context) => {
        onErrorBranch(queryClient, branchId, context);
        options?.onError?.(error, branchId, context);
      },
      onSettled: (data, error, branchId, context) => {
        onSettledBranch(queryClient, branchId);
        options?.onSettled?.(data, error, branchId, context);
      },
      onSuccess: (data, branchId, context) => {
        options?.onSuccess?.(data, branchId, context);
      }
    });
  }
};

export const branches = hooks;
