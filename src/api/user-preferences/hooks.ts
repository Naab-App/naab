import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import { keys } from './keys';
import { functions } from './requests';
import type {
  UpdateUserPreferencesRequest,
  UserPreferencesResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const hooks = {
  useGetUserPreferences: (
    options?: Omit<
      UseQueryOptions<UserPreferencesResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(),
      queryFn: functions.getUserPreferences,
      staleTime: options?.staleTime ?? STALE_TIME,
      ...options
    });
  },

  useUpdateUserPreferences: (
    options?: MutationCallbacks<
      UserPreferencesResponse,
      UpdateUserPreferencesRequest,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UserPreferencesResponse,
      Error,
      UpdateUserPreferencesRequest,
      undefined
    >({
      mutationKey: keys.update,
      mutationFn: functions.updateUserPreferences,
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.detail(), data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.detail() });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const userPreferences = hooks;
