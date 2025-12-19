import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { treatmentPlansKeys } from './keys';
import {
  addProcedureFn,
  createTreatmentPlanFn,
  deleteProcedureFn,
  deleteTreatmentPlanFn,
  getTreatmentPlanFn,
  getTreatmentPlansFn,
  updateProcedureFn,
  updateTreatmentPlanFn
} from './requests';
import type {
  AddProcedureRequest,
  AddProcedureResponse,
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  UpdateProcedureRequest,
  UpdateProcedureResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

export const treatmentPlans = {
  useGetTreatmentPlans: (
    params?: GetTreatmentPlansQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getTreatmentPlansFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: treatmentPlansKeys.list(params),
      queryFn: () => getTreatmentPlansFn(params),
      ...options
    });
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getTreatmentPlanFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: treatmentPlansKeys.detail(treatmentPlanId),
      queryFn: () => getTreatmentPlanFn(treatmentPlanId),
      enabled: !!treatmentPlanId,
      ...options
    });
  },

  useCreateTreatmentPlan: (
    options?: UseMutationOptions<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.create,
      mutationFn: createTreatmentPlanFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: UseMutationOptions<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        updateTreatmentPlanFn(treatmentPlanId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteTreatmentPlan: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.delete,
      mutationFn: async (treatmentPlanId: string) => {
        await deleteTreatmentPlanFn(treatmentPlanId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.removeQueries({
          queryKey: treatmentPlansKeys.detail(variables)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  // Procedures

  useAddProcedure: (
    options?: UseMutationOptions<
      AddProcedureResponse,
      Error,
      { treatmentPlanId: string; body: AddProcedureRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.addProcedure,
      mutationFn: ({ treatmentPlanId, body }) => addProcedureFn(treatmentPlanId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateProcedure: (
    options?: UseMutationOptions<
      UpdateProcedureResponse,
      Error,
      { treatmentPlanId: string; procedureId: string; body: UpdateProcedureRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.updateProcedure,
      mutationFn: ({ treatmentPlanId, procedureId, body }) =>
        updateProcedureFn(treatmentPlanId, procedureId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteProcedure: (
    options?: UseMutationOptions<
      void,
      Error,
      { treatmentPlanId: string; procedureId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: treatmentPlansKeys.deleteProcedure,
      mutationFn: async ({ treatmentPlanId, procedureId }) => {
        await deleteProcedureFn(treatmentPlanId, procedureId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};


