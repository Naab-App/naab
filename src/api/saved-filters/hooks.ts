import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import {
  type SavedFilterOptimisticContext,
  onErrorSavedFilter,
  onMutateCreateSavedFilter,
  onMutateDeleteSavedFilter,
  onMutateUpdateSavedFilter,
  onSettledSavedFilter,
  setSavedFilterFromResponse,
  setCreatedSavedFilterIdFromResponse
} from './cache-utils';
import { savedFiltersKeys } from './keys';
import { functions } from './requests';
import type {
  CreateSavedFilterRequest,
  SavedFilterResponse,
  SavedFiltersQueryOptions,
  UpdateSavedFilterRequest
} from './types';

export const hooks = {
  useGetSavedFilters: (
    feature: string,
    options?: SavedFiltersQueryOptions<SavedFilterResponse[]>
  ) => {
    return useQuery({
      queryKey: savedFiltersKeys.list(feature),
      queryFn: () => functions.getSavedFilters({ feature }),
      enabled: !!feature,
      ...options
    });
  },

  useCreateSavedFilter: (
    options?: UseMutationOptions<
      SavedFilterResponse,
      Error,
      CreateSavedFilterRequest,
      SavedFilterOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      SavedFilterResponse,
      Error,
      CreateSavedFilterRequest,
      SavedFilterOptimisticContext
    >({
      mutationKey: savedFiltersKeys.create,
      mutationFn: functions.createSavedFilter,
      ...options,
      onMutate: (variables) =>
        onMutateCreateSavedFilter(queryClient, variables),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        if (onMutateResult?.tempId) {
          setCreatedSavedFilterIdFromResponse(
            queryClient,
            variables.feature,
            onMutateResult.tempId,
            data
          );
        }
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorSavedFilter(queryClient, variables.feature, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useUpdateSavedFilter: (
    options?: UseMutationOptions<
      SavedFilterResponse,
      Error,
      { filterId: string; body: UpdateSavedFilterRequest; feature: string },
      SavedFilterOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      SavedFilterResponse,
      Error,
      { filterId: string; body: UpdateSavedFilterRequest; feature: string },
      SavedFilterOptimisticContext
    >({
      mutationKey: savedFiltersKeys.update,
      mutationFn: ({ filterId, body }) =>
        functions.updateSavedFilter(filterId, body),
      ...options,
      onMutate: ({ filterId, body, feature }) =>
        onMutateUpdateSavedFilter(queryClient, filterId, body, feature),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        setSavedFilterFromResponse(
          queryClient,
          variables.feature,
          variables.filterId,
          data
        );
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorSavedFilter(queryClient, variables.feature, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useDeleteSavedFilter: (
    options?: UseMutationOptions<
      undefined,
      Error,
      { filterId: string; feature: string },
      SavedFilterOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      undefined,
      Error,
      { filterId: string; feature: string },
      SavedFilterOptimisticContext
    >({
      mutationKey: savedFiltersKeys.delete,
      mutationFn: async ({ filterId }) => {
        await functions.deleteSavedFilter(filterId);

        return undefined;
      },
      ...options,
      onMutate: ({ filterId, feature }) =>
        onMutateDeleteSavedFilter(queryClient, filterId, feature),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorSavedFilter(queryClient, variables.feature, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        onSettledSavedFilter(queryClient, variables.feature);
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  }
};
