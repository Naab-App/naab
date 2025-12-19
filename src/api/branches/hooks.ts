import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { branchesKeys } from './keys';
import {
  createBranchFn,
  deleteBranchFn,
  getBranchFn,
  getBranchesFn,
  updateBranchFn
} from './requests';
import type {
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from './types';

export const branches = {
  useGetBranches: (
    params?: GetBranchesQueryParams,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getBranchesFn>>, Error>
  ) => {
    return useQuery({
      queryKey: branchesKeys.list(params),
      queryFn: () => getBranchesFn(params),
      ...options
    });
  },

  useGetBranch: (
    branchId: string,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getBranchFn>>, Error>
  ) => {
    return useQuery({
      queryKey: branchesKeys.detail(branchId),
      queryFn: () => getBranchFn(branchId),
      enabled: !!branchId,
      ...options
    });
  },

  useCreateBranch: (
    options?: UseMutationOptions<
      CreateBranchResponse,
      Error,
      CreateBranchRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: branchesKeys.create,
      mutationFn: createBranchFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: branchesKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateBranch: (
    options?: UseMutationOptions<
      UpdateBranchResponse,
      Error,
      { branchId: string; body: UpdateBranchRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: branchesKeys.update,
      mutationFn: ({ branchId, body }) => updateBranchFn(branchId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: branchesKeys.all });
        queryClient.invalidateQueries({
          queryKey: branchesKeys.detail(variables.branchId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteBranch: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: branchesKeys.delete,
      mutationFn: async (branchId: string) => {
        await deleteBranchFn(branchId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: branchesKeys.all });
        queryClient.removeQueries({ queryKey: branchesKeys.detail(variables) });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};


