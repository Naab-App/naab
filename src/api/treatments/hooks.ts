import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  onErrorTreatment,
  onMutateCreateTreatment,
  onMutateUpdateTreatment,
  onSettledTreatment,
  type TreatmentOptimisticContext
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentsQueryOptions,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from './types';

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const hooks = {
  useGetTreatments: (
    params?: GetTreatmentsQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatments>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatments(params),
      ...options
    });
  },

  useGetTreatmentsSummary: (
    params?: GetTreatmentsSummaryQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentsSummary>>
    >
  ) => {
    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreatmentsSummary(params),
      ...options
    });
  },

  useGetTreatment: (
    treatmentId: string,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatment>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(treatmentId),
      queryFn: () => functions.getTreatment(treatmentId),
      enabled: !!treatmentId,
      ...options
    });
  },

  useCreateTreatment: (
    options?: MutationCallbacks<
      CreateTreatmentResponse,
      CreateTreatmentRequest,
      TreatmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createTreatment,
      onMutate: async (newTreatment) => {
        const context = await onMutateCreateTreatment(
          queryClient,
          newTreatment
        );
        await options?.onMutate?.(newTreatment);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatment(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTreatment(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatment: (
    options?: MutationCallbacks<
      UpdateTreatmentResponse,
      { treatmentId: string; body: UpdateTreatmentRequest },
      TreatmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = { treatmentId: string; body: UpdateTreatmentRequest };

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ treatmentId, body }: Variables) =>
        functions.updateTreatment(treatmentId, body),
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdateTreatment(
          queryClient,
          variables.treatmentId,
          variables.body
        );
        await options?.onMutate?.(variables);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatment(queryClient, variables.treatmentId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTreatment(queryClient, variables.treatmentId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const treatments = hooks;
