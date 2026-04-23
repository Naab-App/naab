import {
  useMutation,
  type MutationListenerOptions
} from '@/lib/convex/mutation-state';

import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { functions } from '@/lib/convex/data/requests/saved-filters';
import type {
  CreateSavedFilterRequest,
  SavedFilterResponse,
  SavedFiltersQueryOptions,
  UpdateSavedFilterRequest
} from '@/lib/convex/api';

export const hooks = {
  useGetSavedFilters: (
    feature: string,
    options?: SavedFiltersQueryOptions<SavedFilterResponse[]>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const featureEnabled = !!feature;
    const userEnabled = options?.enabled !== false;
    const shouldRun = featureEnabled && userEnabled;
    const list = useConvexQuery(
      convexApi.savedFilters.list,
      shouldRun && !convexAuthedQuerySkip ? { feature } : 'skip'
    );
    const isLoading =
      shouldRun &&
      (convexAuthedQuerySkip || (list === undefined && !convexAuthedQuerySkip));

    return {
      data: list,
      isLoading,
      isPending: isLoading,
      isError: false,
      error: null
    };
  },

  useCreateSavedFilter: (
    options?: MutationListenerOptions<
      SavedFilterResponse,
      Error,
      CreateSavedFilterRequest
    >
  ) => {
    return useMutation({
      mutationKey: ['saved-filters', 'create'] as const,
      mutationFn: functions.createSavedFilter,
      ...options
    });
  },

  useUpdateSavedFilter: (
    options?: MutationListenerOptions<
      SavedFilterResponse,
      Error,
      { filterId: string; body: UpdateSavedFilterRequest; feature: string }
    >
  ) => {
    return useMutation({
      mutationKey: ['saved-filters', 'update'] as const,
      mutationFn: ({ filterId, body }) =>
        functions.updateSavedFilter(filterId, body),
      ...options
    });
  },

  useDeleteSavedFilter: (
    options?: MutationListenerOptions<
      undefined,
      Error,
      { filterId: string; feature: string }
    >
  ) => {
    return useMutation({
      mutationKey: ['saved-filters', 'delete'] as const,
      mutationFn: async ({ filterId }) => {
        await functions.deleteSavedFilter(filterId);

        return undefined;
      },
      ...options
    });
  }
};
