import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { userPreferencesKeys } from './keys';
import { getUserPreferencesFn, updateUserPreferencesFn } from './requests';
import type {
  UpdateUserPreferencesRequest,
  UserPreferencesResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const userPreferences = {
  useGetUserPreferences: (
    options?: Omit<
      UseQueryOptions<UserPreferencesResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: userPreferencesKeys.detail(),
      queryFn: getUserPreferencesFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useUpdateUserPreferences: (
    options?: UseMutationOptions<
      UserPreferencesResponse,
      Error,
      UpdateUserPreferencesRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: userPreferencesKeys.update,
      mutationFn: updateUserPreferencesFn,
      ...options,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(userPreferencesKeys.detail(), data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  }
};
