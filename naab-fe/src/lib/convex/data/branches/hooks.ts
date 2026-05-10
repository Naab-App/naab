import { api as convexApi } from '@/lib/convex/api';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import type {
  BranchesQueryOptions,
  CreateBranchRequest,
  CreateBranchResponse,
  DeleteBranchResponse,
  GetBranchCollectionQueryParams,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/data/branches/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetBranch: (branchId: string, options?: BranchesQueryOptions) => {
    const isEnabled = !!branchId && (options?.enabled ?? true);
    const query = useQuery({
      ...branchQueries.detail(branchId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: BranchesQueryOptions
  ) => {
    const query = useQuery({
      ...branchQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetBranchCollection: (
    params?: GetBranchCollectionQueryParams,
    options?: BranchesQueryOptions
  ) => {
    const query = useQuery({
      ...branchQueries.collection(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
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

    return useConvexMutationRequest({
      mutation: ({ branchId, body }) =>
        updateBranch({
          branchId,
          ...body
        }),
      ...options
    });
  },

  useDeleteBranch: (
    options?: MutationCallbacks<DeleteBranchResponse, string, void>
  ) => {
    const deleteBranch = useConvexMutation(convexApi.branches.remove);

    return useConvexMutationRequest({
      mutation: (branchId: string) => deleteBranch({ branchId }),
      ...options
    });
  }
};

export const branches = hooks;
