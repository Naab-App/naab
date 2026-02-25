import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { onSettledSavedFilter } from './cache-utils';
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
      CreateSavedFilterRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: savedFiltersKeys.create,
      mutationFn: functions.createSavedFilter,
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledSavedFilter(queryClient, variables?.feature);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useUpdateSavedFilter: (
    options?: UseMutationOptions<
      SavedFilterResponse,
      Error,
      { filterId: string; body: UpdateSavedFilterRequest; feature: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: savedFiltersKeys.update,
      mutationFn: ({ filterId, body }) =>
        functions.updateSavedFilter(filterId, body),
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledSavedFilter(queryClient, variables?.feature);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useDeleteSavedFilter: (
    options?: UseMutationOptions<
      undefined,
      Error,
      { filterId: string; feature: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: savedFiltersKeys.delete,
      mutationFn: async ({ filterId }) => {
        await functions.deleteSavedFilter(filterId);

        return undefined;
      },
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledSavedFilter(queryClient, variables?.feature);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  }
};
