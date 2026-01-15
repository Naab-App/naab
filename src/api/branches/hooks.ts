import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type BranchOptimisticContext,
  onErrorBranch,
  onMutateCreateBranch,
  onMutateDeleteBranch,
  onMutateUpdateBranch,
  onSettledBranch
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

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const branches = {
  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: BranchesQueryOptions<Awaited<ReturnType<typeof getBranchesFn>>>
  ) => {
    return useQuery({
      queryKey: branchesKeys.list(params),
      queryFn: () => getBranchesFn(params),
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
      ...options
    });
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
      mutationKey: branchesKeys.create,
      mutationFn: createBranchFn,
      onMutate: async (newBranch) => {
        const context = await onMutateCreateBranch(queryClient, newBranch);
        await options?.onMutate?.(newBranch);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorBranch(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledBranch(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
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
    type Variables = { branchId: string; body: UpdateBranchRequest };
    return useMutation({
      mutationKey: branchesKeys.update,
      mutationFn: ({ branchId, body }: Variables) =>
        updateBranchFn(branchId, body),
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
      onSettled: (data, error, variables, context) => {
        onSettledBranch(queryClient, variables.branchId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteBranch: (
    options?: MutationCallbacks<void, string, BranchOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: branchesKeys.delete,
      mutationFn: async (branchId: string) => {
        await deleteBranchFn(branchId);
      },
      onMutate: async (branchId) => {
        const context = await onMutateDeleteBranch(queryClient, branchId);
        await options?.onMutate?.(branchId);
        return context;
      },
      onError: (error, branchId, context) => {
        onErrorBranch(queryClient, branchId, context);
        options?.onError?.(error, branchId, context);
      },
      onSettled: (data, error, branchId, context) => {
        onSettledBranch(queryClient, branchId);
        queryClient.removeQueries({ queryKey: branchesKeys.detail(branchId) });
        options?.onSettled?.(data, error, branchId, context);
      },
      onSuccess: (data, branchId, context) => {
        options?.onSuccess?.(data, branchId, context);
      }
    });
  }
};
