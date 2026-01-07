import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  onErrorBranch,
  onMutateCreateBranch,
  onMutateDeleteBranch,
  onMutateUpdateBranch,
  onSettledBranch,
  type BranchOptimisticContext
} from './cache-utils';
import { branchesKeys } from './keys';
import {
  createBranchFn,
  deleteBranchFn,
  getBranchFn,
  getBranchesFn,
  updateBranchFn
} from './requests';
import type {
  BranchesQueryOptions,
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const branches = {
  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: BranchesQueryOptions<Awaited<ReturnType<typeof getBranchesFn>>>
  ) => {
    return useQuery({
      queryKey: branchesKeys.list(params),
      queryFn: () => getBranchesFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetBranch: (
    branchId: string,
    options?: BranchesQueryOptions<Awaited<ReturnType<typeof getBranchFn>>>
  ) => {
    return useQuery({
      queryKey: branchesKeys.detail(branchId),
      queryFn: () => getBranchFn(branchId),
      enabled: !!branchId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreateBranch: (
    options?: UseMutationOptions<
      CreateBranchResponse,
      Error,
      CreateBranchRequest,
      BranchOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: branchesKeys.create,
      mutationFn: createBranchFn,
      onMutate: async (newBranch, mutationCtx) => {
        const context = await onMutateCreateBranch(queryClient, newBranch);
        await options?.onMutate?.(newBranch, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorBranch(queryClient, undefined, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledBranch(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useUpdateBranch: (
    options?: UseMutationOptions<
      UpdateBranchResponse,
      Error,
      { branchId: string; body: UpdateBranchRequest },
      BranchOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    type Variables = { branchId: string; body: UpdateBranchRequest };
    
    return useMutation({
      mutationKey: branchesKeys.update,
      mutationFn: ({ branchId, body }: Variables) => updateBranchFn(branchId, body),
      onMutate: async (variables: Variables, mutationCtx) => {
        const context = await onMutateUpdateBranch(
          queryClient,
          variables.branchId,
          variables.body
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorBranch(queryClient, variables.branchId, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledBranch(queryClient, variables.branchId);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useDeleteBranch: (
    options?: UseMutationOptions<void, Error, string, BranchOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: branchesKeys.delete,
      mutationFn: async (branchId: string) => {
        await deleteBranchFn(branchId);
      },
      onMutate: async (branchId, mutationCtx) => {
        const context = await onMutateDeleteBranch(queryClient, branchId);
        await options?.onMutate?.(branchId, mutationCtx);
        return context;
      },
      onError: (error, branchId, context, mutationCtx) => {
        onErrorBranch(queryClient, branchId, context);
        options?.onError?.(error, branchId, context, mutationCtx);
      },
      onSettled: (data, error, branchId, context, mutationCtx) => {
        onSettledBranch(queryClient, branchId);
        queryClient.removeQueries({ queryKey: branchesKeys.detail(branchId) });
        options?.onSettled?.(data, error, branchId, context, mutationCtx);
      },
      onSuccess: (data, branchId, context, mutationCtx) => {
        options?.onSuccess?.(data, branchId, context, mutationCtx);
      }
    });
  }
};
