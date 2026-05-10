import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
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
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const SAVED_FILTER_QUERY_NAMES = new Set([
  getFunctionName(convexApi.savedFilters.list),
  getFunctionName(convexApi.savedFilters.get)
]);

function refreshSavedFilterQueries(queryClient: QueryClient): void {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    SAVED_FILTER_QUERY_NAMES
  ).catch(() => undefined);
}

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
    const queryClient = useQueryClient();
    const createSavedFilter = useConvexMutation(convexApi.savedFilters.create);

    return useConvexMutationRequest({
      mutation: (body: CreateSavedFilterRequest) => createSavedFilter(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshSavedFilterQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateSavedFilter: (
    options?: MutationCallbacks<
      UpdateSavedFilterResponse,
      { filterId: string; body: UpdateSavedFilterRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateSavedFilter = useConvexMutation(convexApi.savedFilters.update);

    return useConvexMutationRequest({
      mutation: ({ filterId, body }) =>
        updateSavedFilter({
          filterId,
          ...body
        }),
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshSavedFilterQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteSavedFilter: (
    options?: MutationCallbacks<DeleteSavedFilterResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteSavedFilter = useConvexMutation(convexApi.savedFilters.remove);

    return useConvexMutationRequest({
      mutation: (filterId: string) => deleteSavedFilter({ filterId }),
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshSavedFilterQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const savedFilters = hooks;
