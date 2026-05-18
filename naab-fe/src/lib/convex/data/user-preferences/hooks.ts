import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as userPreferencesQueries } from '@/lib/convex/data/user-preferences/queries';
import type {
  UpdateUserPreferencesRequest,
  UpdateUserPreferencesResponse,
  UserPreferencesQueryOptions
} from '@/lib/convex/data/user-preferences/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetUserPreferences: (options?: UserPreferencesQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...userPreferencesQueries.current(undefined, isEnabled),
      retry: 1
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useUpdateUserPreferences: (
    options?: MutationCallbacks<
      UpdateUserPreferencesResponse,
      UpdateUserPreferencesRequest,
      void
    >
  ) => {
    const updateUserPreferences = useConvexMutation(
      convexApi.userPreferences.updateMy
    );

    return useConvexMutationRequest({
      mutation: (body: UpdateUserPreferencesRequest) =>
        updateUserPreferences(body),
      ...options
    });
  }
};

export const userPreferences = hooks;
