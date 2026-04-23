import { api as convexApi } from '@/lib/convex/api';
import type {
  CreateSavedFilterRequest,
  SavedFilterResponse,
  SavedFiltersQueryOptions,
  UpdateSavedFilterRequest
} from '@/lib/convex/api';
import type { AsyncRequestListenerOptions } from '@/lib/convex/async-request';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import {
  useMutation as useConvexMutation,
  useQuery as useConvexQuery
} from '@/lib/convex/convex-react-bindings';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import type { FunctionArgs } from 'convex/server';

function toUpdateSavedFilterArgs(
  filterId: string,
  body: UpdateSavedFilterRequest
): FunctionArgs<typeof convexApi.savedFilters.update> {
  return castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.update>>({
    filterId,
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.filterData !== undefined ? { filterData: body.filterData } : {})
  });
}

export const hooks = {
  useGetSavedFilters: (feature: string, options?: SavedFiltersQueryOptions) => {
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
      isLoading
    };
  },

  useCreateSavedFilter: (
    options?: AsyncRequestListenerOptions<
      SavedFilterResponse,
      Error,
      CreateSavedFilterRequest
    >
  ) => {
    const createSavedFilter = useConvexMutation(convexApi.savedFilters.create);

    return useConvexMutationRequest({
      mutation: (body: CreateSavedFilterRequest) =>
        createSavedFilter(
          castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.create>>(
            body
          )
        ),
      ...options
    });
  },

  useUpdateSavedFilter: (
    options?: AsyncRequestListenerOptions<
      SavedFilterResponse,
      Error,
      { filterId: string; body: UpdateSavedFilterRequest; feature: string }
    >
  ) => {
    const updateSavedFilter = useConvexMutation(convexApi.savedFilters.update);

    return useConvexMutationRequest({
      mutation: ({ filterId, body }) =>
        updateSavedFilter(toUpdateSavedFilterArgs(filterId, body)),
      ...options
    });
  },

  useDeleteSavedFilter: (
    options?: AsyncRequestListenerOptions<
      undefined,
      Error,
      { filterId: string; feature: string }
    >
  ) => {
    const deleteSavedFilter = useConvexMutation(convexApi.savedFilters.remove);

    return useConvexMutationRequest({
      mutation: async ({ filterId }) => {
        await deleteSavedFilter(
          castConvexArgs<FunctionArgs<typeof convexApi.savedFilters.remove>>({
            filterId
          })
        );

        return undefined;
      },
      ...options
    });
  }
};
