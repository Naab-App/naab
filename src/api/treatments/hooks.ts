import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type {
  IdBodyMutationVariables,
  MutationCallbacks
} from '../common/types';
import {
  type TreatmentOptimisticContext,
  onErrorTreatment,
  onMutateCreateTreatment,
  onMutateUpdateTreatment,
  onSettledCreateTreatment,
  onSettledTreatment,
  onSuccessCreateTreatment,
  onSuccessUpdateTreatment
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

type UpdateTreatmentVariables = IdBodyMutationVariables<
  'treatmentId',
  UpdateTreatmentRequest
>;

export const hooks = {
  useGetTreatments: (
    params?: GetTreatmentsQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatments>>
    >
  ) => {
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatments(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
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
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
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
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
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
        onSettledCreateTreatment(queryClient, data?.id);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        onSuccessCreateTreatment(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatment: (
    options?: MutationCallbacks<
      UpdateTreatmentResponse,
      UpdateTreatmentVariables,
      TreatmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ treatmentId, body }: UpdateTreatmentVariables) =>
        functions.updateTreatment(treatmentId, body),
      onMutate: async (variables: UpdateTreatmentVariables) => {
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
        onSuccessUpdateTreatment(queryClient, variables.treatmentId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const treatments = hooks;
