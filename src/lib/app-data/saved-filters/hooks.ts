import {
  type MutationListenerOptions,
  useMutation
} from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const featureEnabled = !!feature;
    const userEnabled = options?.enabled !== false;
    const shouldRun = featureEnabled && userEnabled;
    const list = useConvexQuery(
      convexApi.savedFilters.list,
      shouldRun && !convexAuthedQuerySkip
        ? { feature }
        : 'skip'
    );
    const isLoading =
      shouldRun &&
      (convexAuthedQuerySkip ||
        (list === undefined && !convexAuthedQuerySkip));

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
      mutationKey: savedFiltersKeys.create,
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
      mutationKey: savedFiltersKeys.update,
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
      mutationKey: savedFiltersKeys.delete,
      mutationFn: async ({ filterId }) => {
        await functions.deleteSavedFilter(filterId);

        return undefined;
      },
      ...options
    });
  }
};
