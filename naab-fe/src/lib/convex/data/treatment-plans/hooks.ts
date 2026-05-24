import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  type OptimisticTreatmentPlanCreateSnapshot,
  applyOptimisticTreatmentPlanCreate,
  applyOptimisticTreatmentPlanDelete,
  applyOptimisticTreatmentPlanUpdate,
  replaceOptimisticTreatmentPlanCreate,
  replaceOptimisticTreatmentPlanUpdate
} from '@/lib/convex/data/treatment-plans/optimistics';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type {
  CreateTreatmentPlanMutationVariables,
  CreateTreatmentPlanRequest,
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
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  invalidateInvoiceConvexQueries,
  invalidateTreatmentPlanConvexQueries,
  invalidateVisitConvexQueries
} from '@/lib/convex/optimistics';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

type CreateTreatmentPlanCallbacks = MutationCallbacks<
  CreateTreatmentPlanResponse,
  CreateTreatmentPlanMutationVariables,
  void
> & {
  onOptimistic?: (
    snapshot: OptimisticTreatmentPlanCreateSnapshot,
    variables: CreateTreatmentPlanMutationVariables
  ) => void;
};

function refreshInvoiceQueriesInBackground(queryClient: QueryClient) {
  void invalidateInvoiceConvexQueries(queryClient);
}

function refreshTreatmentPlanQueriesInBackground(queryClient: QueryClient) {
  void invalidateTreatmentPlanConvexQueries(queryClient);
}

function refreshVisitQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
}

function toCreateTreatmentPlanArgs(
  body: CreateTreatmentPlanMutationVariables
): CreateTreatmentPlanRequest {
  const { optimisticContext: _optimisticContext, ...args } = body;

  return args;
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

  useCreateTreatmentPlan: (options?: CreateTreatmentPlanCallbacks) => {
    const queryClient = useQueryClient();
    const createTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.create
    );
    const { onOptimistic, ...mutationOptions } = options ?? {};

    return useConvexMutationRequest({
      mutation: async (body) => {
        const optimisticTreatmentPlan = applyOptimisticTreatmentPlanCreate(
          queryClient,
          body
        );

        try {
          onOptimistic?.(optimisticTreatmentPlan, body);
          const data = await createTreatmentPlan(
            toCreateTreatmentPlanArgs(body)
          );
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
          refreshInvoiceQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...mutationOptions,
      onSuccess: async (data, variables, context) => {
        await mutationOptions.onSuccess?.(data, variables, context);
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
    const queryClient = useQueryClient();
    const updateTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.update
    );

    return useConvexMutationRequest({
      mutation: async ({ treatmentPlanId, body }) => {
        const optimisticUpdate = applyOptimisticTreatmentPlanUpdate(
          queryClient,
          treatmentPlanId,
          body
        );

        try {
          const data = await updateTreatmentPlan({
            treatmentPlanId,
            ...body
          });
          replaceOptimisticTreatmentPlanUpdate(
            queryClient,
            optimisticUpdate,
            data
          );

          return data;
        } catch (error) {
          optimisticUpdate.rollback();
          refreshTreatmentPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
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
        const optimisticDelete = applyOptimisticTreatmentPlanDelete(
          queryClient,
          treatmentPlanId
        );

        try {
          return await deleteTreatmentPlan({ treatmentPlanId });
        } catch (error) {
          optimisticDelete.rollback();
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshInvoiceQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
