import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticSavedFilterCreate,
  applyOptimisticSavedFilterDelete,
  applyOptimisticSavedFilterUpdate,
  replaceOptimisticSavedFilterCreate,
  replaceOptimisticSavedFilterDelete,
  replaceOptimisticSavedFilterUpdate
} from '@/lib/convex/data/saved-filters/optimistics';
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
      mutation: async (body: CreateSavedFilterRequest) => {
        const optimisticSavedFilter = applyOptimisticSavedFilterCreate(
          queryClient,
          body
        );

        try {
          const data = await createSavedFilter(body);
          replaceOptimisticSavedFilterCreate(
            queryClient,
            optimisticSavedFilter,
            data
          );

          return data;
        } catch (error) {
          optimisticSavedFilter.rollback();
          refreshSavedFilterQueries(queryClient);

          throw error;
        }
      },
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
      mutation: async ({ filterId, body }) => {
        const optimisticSavedFilter = applyOptimisticSavedFilterUpdate(
          queryClient,
          filterId,
          body
        );

        try {
          const data = await updateSavedFilter({
            filterId,
            ...body
          });
          replaceOptimisticSavedFilterUpdate(
            queryClient,
            optimisticSavedFilter,
            data
          );

          return data;
        } catch (error) {
          optimisticSavedFilter.rollback();
          refreshSavedFilterQueries(queryClient);

          throw error;
        }
      },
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
      mutation: async (filterId: string) => {
        const optimisticDelete = applyOptimisticSavedFilterDelete(
          queryClient,
          filterId
        );

        try {
          const data = await deleteSavedFilter({ filterId });
          replaceOptimisticSavedFilterDelete(
            queryClient,
            optimisticDelete,
            data
          );

          return data;
        } catch (error) {
          optimisticDelete.rollback();
          refreshSavedFilterQueries(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshSavedFilterQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const savedFilters = hooks;
