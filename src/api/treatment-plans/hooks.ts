import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type TreatmentPlanCascadeOptimisticSnapshot,
  applyOptimisticTreatmentPlanCascadeRemoval,
  restoreTreatmentPlanCascadeSnapshots
} from '../invoices/cache-utils';
import { invoicesKeys } from '../invoices/keys';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse } from '../visits/types';
import {
  type CreateTreatmentPlanMutationVariables,
  type TreatmentPlanOptimisticContext,
  onErrorTreatmentPlan,
  onMutateCreateTreatmentPlan,
  onMutateUpdateTreatmentPlan,
  setCreatedTreatmentPlanFromResponse,
  setUpdatedTreatmentPlanFromResponse
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

export type DeleteTreatmentPlanOptimisticContext = {
  previousVisitLists: [readonly unknown[], VisitListResponse | undefined][];
} & TreatmentPlanCascadeOptimisticSnapshot;

export const hooks = {
  useGetTreatmentPlans: (
    filters?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getTreatmentPlans(filters),
      ...options
    });
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(treatmentPlanId),
      queryFn: () => functions.getTreatmentPlan(treatmentPlanId),
      enabled: !!treatmentPlanId,
      ...options
    });
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanMutationVariables,
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanMutationVariables,
      TreatmentPlanOptimisticContext
    >({
      mutationKey: keys.create,
      mutationFn: ({ clientTempId: _clientTempId, ...body }) =>
        functions.createTreatmentPlan(body),
      onMutate: async (variables) => {
        const context = await onMutateCreateTreatmentPlan(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setCreatedTreatmentPlanFromResponse(queryClient, data, context);
        queryClient.invalidateQueries({ queryKey: visitsKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        functions.updateTreatmentPlan(treatmentPlanId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdateTreatmentPlan(
          queryClient,
          variables.treatmentPlanId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, variables.treatmentPlanId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.invalidateQueries({
          queryKey: keys.detail(variables.treatmentPlanId)
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setUpdatedTreatmentPlanFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteTreatmentPlan: (
    options?: MutationCallbacks<
      void,
      string,
      DeleteTreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      string,
      DeleteTreatmentPlanOptimisticContext
    >({
      mutationKey: keys.delete,
      mutationFn: async (treatmentPlanId) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onMutate: async (treatmentPlanId) => {
        await queryClient.cancelQueries({
          queryKey: visitsKeys.lists(),
          exact: false
        });
        const visitListQueries = queryClient.getQueriesData<VisitListResponse>({
          queryKey: visitsKeys.lists()
        });
        const previousVisitLists = visitListQueries.map(
          ([key, data]) =>
            [key, data] as [readonly unknown[], VisitListResponse | undefined]
        );
        const cascade = await applyOptimisticTreatmentPlanCascadeRemoval(
          queryClient,
          treatmentPlanId,
          visitListQueries as [
            readonly unknown[],
            VisitListResponse | undefined
          ][]
        );
        await options?.onMutate?.(treatmentPlanId);

        return { previousVisitLists, ...cascade };
      },
      onError: (error, treatmentPlanId, context) => {
        if (context) {
          for (const [key, data] of context.previousVisitLists) {
            queryClient.setQueryData(key, data);
          }
          restoreTreatmentPlanCascadeSnapshots(queryClient, context);
        }
        options?.onError?.(error, treatmentPlanId, context);
      },
      onSettled: (data, error, treatmentPlanId, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.removeQueries({ queryKey: keys.detail(treatmentPlanId) });
        queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSettled?.(data, error, treatmentPlanId, context);
      },
      onSuccess: (data, treatmentPlanId, context) => {
        options?.onSuccess?.(data, treatmentPlanId, context);
      }
    });
  }
};

export const treatmentPlans = hooks;
