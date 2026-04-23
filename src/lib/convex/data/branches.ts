import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  BranchListResponse,
  BranchResponse,
  BranchesQueryOptions,
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/api';
import {
  useMutation as useConvexMutation,
  useQuery as useConvexQuery
} from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { toConvexBranchListArgs } from '@/lib/convex/data/requests/branches';
import { useRetainedQueryResult } from '@/lib/convex/retained-query-result';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';

function resolveBranchesEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: BranchesQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexBranchListArgs(params);
    }, [isEnabled, params]);

    const query = useConvexQuery(convexApi.branches.listPage, queryArgs) as
      | BranchListResponse
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useGetBranch: (branchId: string, options?: BranchesQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled =
      !!branchId && resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !branchId) {
        return 'skip' as const;
      }

      return { branchId };
    }, [branchId, isEnabled]);

    const query = useConvexQuery(convexApi.branches.get, queryArgs) as
      | BranchResponse
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useCreateBranch: (
    options?: MutationCallbacks<CreateBranchResponse, CreateBranchRequest, void>
  ) => {
    const createBranch = useConvexMutation(convexApi.branches.create);

    return useConvexMutationRequest({
      mutation: (body: CreateBranchRequest) => createBranch(body),
      ...options
    });
  },

  useUpdateBranch: (
    options?: MutationCallbacks<
      UpdateBranchResponse,
      { branchId: string; body: UpdateBranchRequest },
      void
    >
  ) => {
    const updateBranch = useConvexMutation(convexApi.branches.update);

    interface Variables {
      branchId: string;
      body: UpdateBranchRequest;
    }

    return useConvexMutationRequest({
      mutation: ({ branchId, body }: Variables) =>
        updateBranch({
          branchId,
          ...body
        }),
      ...options
    });
  },

  useDeleteBranch: (options?: MutationCallbacks<void, string, void>) => {
    const deleteBranch = useConvexMutation(convexApi.branches.remove);

    return useConvexMutationRequest({
      mutation: async (branchId: string) => {
        await deleteBranch({ branchId });
      },
      ...options
    });
  }
};

export const branches = hooks;
