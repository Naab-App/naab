import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type UserPreferencesOptimisticContext,
  onErrorUserPreferences,
  onMutateUpdateUserPreferences,
  onSuccessUserPreferences
} from './cache-utils';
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
      UserPreferencesOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UserPreferencesResponse,
      Error,
      UpdateUserPreferencesRequest,
      UserPreferencesOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: functions.updateUserPreferences,
      onMutate: async (variables) => {
        const context = await onMutateUpdateUserPreferences(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        onSuccessUserPreferences(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorUserPreferences(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const userPreferences = hooks;
