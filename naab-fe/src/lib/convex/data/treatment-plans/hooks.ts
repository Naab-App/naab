import { api as convexApi } from '@/lib/convex/api';
import {
  invalidateTreatmentPlanConvexQueries,
  invalidateVisitConvexQueries
} from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { removeTreatmentPlanFromCache } from '@/lib/convex/data/treatment-plans/cache-updates';
import {
  applyOptimisticTreatmentPlanCreate,
  replaceOptimisticTreatmentPlanCreate
} from '@/lib/convex/data/treatment-plans/optimistics';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type {
  CreateTreatmentPlanMutationVariables,
  CreateTreatmentPlanResponse,
  DeleteTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from '@/lib/convex/data/treatment-plans/types';
import {
  collectCachedVisitIdsForTreatmentPlan,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache
} from '@/lib/convex/data/visits/cache-updates';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

function refreshTreatmentPlanQueriesInBackground(queryClient: QueryClient) {
  void invalidateTreatmentPlanConvexQueries(queryClient);
}

function refreshVisitQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
}

export const hooks = {
  useGetTreatmentPlans: (
    params?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions
  ) => {
    const query = useQuery({
      ...treatmentPlanQueries.list(params, options?.enabled)
    }) as ReturnType<typeof useQuery> & {
      data: TreatmentPlansListResponse | undefined;
    };

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions
  ) => {
    const isEnabled = !!treatmentPlanId && (options?.enabled ?? true);
    const query = useQuery({
      ...treatmentPlanQueries.detail(treatmentPlanId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: TreatmentPlanResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanMutationVariables,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.create
    );

    return useConvexMutationRequest({
      mutation: async (body) => {
        const optimisticTreatmentPlan = applyOptimisticTreatmentPlanCreate(
          queryClient,
          body
        );

        try {
          const data = await createTreatmentPlan(body);
          replaceOptimisticTreatmentPlanCreate(
            queryClient,
            optimisticTreatmentPlan,
            data
          );

          return data;
        } catch (error) {
          optimisticTreatmentPlan.rollback();
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshTreatmentPlanQueriesInBackground(queryClient);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      void
    >
  ) => {
    const updateTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.update
    );

    return useConvexMutationRequest({
      mutation: ({ treatmentPlanId, body }) =>
        updateTreatmentPlan({
          treatmentPlanId,
          ...body
        }),
      ...options
    });
  },

  useDeleteTreatmentPlan: (
    options?: MutationCallbacks<DeleteTreatmentPlanResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.remove
    );

    return useConvexMutationRequest({
      mutation: async (treatmentPlanId: string) => {
        const visitIds = collectCachedVisitIdsForTreatmentPlan(
          queryClient,
          treatmentPlanId
        );
        removeTreatmentPlanFromCache(queryClient, treatmentPlanId);
        for (const visitId of visitIds) {
          removeVisitFromCache(queryClient, visitId);
          removeDashboardTodayVisitFromCache(queryClient, visitId);
        }

        try {
          return await deleteTreatmentPlan({ treatmentPlanId });
        } catch (error) {
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshTreatmentPlanQueriesInBackground(queryClient);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const treatmentPlans = hooks;
