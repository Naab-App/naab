import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  functions,
  toConvexBranchListArgs
} from '@/lib/convex/data/requests/branches';
import type {
  BranchesQueryOptions,
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/api';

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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getBranches>> | undefined
    >(undefined);
    const { placeholderData, enabled } = options ?? {};
    const isEnabled = resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexBranchListArgs(params);
    }, [isEnabled, params]);

    const query = useConvexQuery(convexApi.branches.listPage, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getBranches>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getBranches>>)
        : shouldUsePlaceholder &&
            !convexAuthedQuerySkip &&
            queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getBranches(params)
      })
    };
  },

  useGetBranch: (
    branchId: string,
    options?: BranchesQueryOptions<
      Awaited<ReturnType<typeof functions.getBranch>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getBranch>> | undefined
    >(undefined);
    const { placeholderData, enabled } = options ?? {};
    const isEnabled =
      !!branchId && resolveBranchesEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !branchId) {
        return 'skip' as const;
      }

      return { branchId };
    }, [branchId, isEnabled]);

    const query = useConvexQuery(convexApi.branches.get, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getBranch>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getBranch>>)
        : shouldUsePlaceholder &&
            !convexAuthedQuerySkip &&
            queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getBranch(branchId)
      })
    };
  },

  useCreateBranch: (
    options?: MutationCallbacks<CreateBranchResponse, CreateBranchRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['branches', 'create'] as const,
      mutationFn: functions.createBranch,
      onSuccess: (data, variables) => {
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
    interface Variables {
      branchId: string;
      body: UpdateBranchRequest;
    }

    return useMutation({
      mutationKey: ['branches', 'update'] as const,
      mutationFn: ({ branchId, body }: Variables) =>
        functions.updateBranch(branchId, body),
      onSuccess: (data, variables) => {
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
    return useMutation({
      mutationKey: ['branches', 'delete'] as const,
      mutationFn: async (branchId: string) => {
        await functions.deleteBranch(branchId);
      },
      onSettled: (data, error, branchId) => {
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
