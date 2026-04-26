import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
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
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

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
    const createTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.create
    );

    return useConvexMutationRequest({
      mutation: ({ clientTempId: _clientTempId, ...body }) =>
        createTreatmentPlan(body),
      ...options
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
    const deleteTreatmentPlan = useConvexMutation(
      convexApi.treatmentPlans.remove
    );

    return useConvexMutationRequest({
      mutation: (treatmentPlanId: string) =>
        deleteTreatmentPlan({ treatmentPlanId }),
      ...options
    });
  }
};

export const treatmentPlans = hooks;
