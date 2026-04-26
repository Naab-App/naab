import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as savedFilterQueries } from '@/lib/convex/data/saved-filters/queries';
import type {
  CreateSavedFilterRequest,
  CreateSavedFilterResponse,
  DeleteSavedFilterResponse,
  GetSavedFiltersQueryParams,
  SavedFiltersQueryOptions,
  UpdateSavedFilterRequest,
  UpdateSavedFilterResponse
} from '@/lib/convex/data/saved-filters/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetSavedFilters: (
    params?: GetSavedFiltersQueryParams,
    options?: SavedFiltersQueryOptions
  ) => {
    const isEnabled = !!params?.feature && (options?.enabled ?? true);
    const query = useQuery({
      ...savedFilterQueries.list(params, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending,
      isLoading: isEnabled && query.isLoading
    };
  },

  useGetSavedFilter: (filterId: string, options?: SavedFiltersQueryOptions) => {
    const isEnabled = !!filterId && (options?.enabled ?? true);
    const query = useQuery({
      ...savedFilterQueries.detail(filterId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreateSavedFilter: (
    options?: MutationCallbacks<
      CreateSavedFilterResponse,
      CreateSavedFilterRequest,
      void
    >
  ) => {
    const createSavedFilter = useConvexMutation(convexApi.savedFilters.create);

    return useConvexMutationRequest({
      mutation: (body: CreateSavedFilterRequest) => createSavedFilter(body),
      ...options
    });
  },

  useUpdateSavedFilter: (
    options?: MutationCallbacks<
      UpdateSavedFilterResponse,
      { filterId: string; body: UpdateSavedFilterRequest },
      void
    >
  ) => {
    const updateSavedFilter = useConvexMutation(convexApi.savedFilters.update);

    return useConvexMutationRequest({
      mutation: ({ filterId, body }) =>
        updateSavedFilter({
          filterId,
          ...body
        }),
      ...options
    });
  },

  useDeleteSavedFilter: (
    options?: MutationCallbacks<DeleteSavedFilterResponse, string, void>
  ) => {
    const deleteSavedFilter = useConvexMutation(convexApi.savedFilters.remove);

    return useConvexMutationRequest({
      mutation: (filterId: string) => deleteSavedFilter({ filterId }),
      ...options
    });
  }
};

export const savedFilters = hooks;
