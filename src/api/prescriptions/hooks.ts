import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  onErrorPrescription,
  onMutateCreatePrescription,
  onMutateDeletePrescription,
  onMutateUpdatePrescription,
  onSettledPrescription
} from './cache-utils';
import type { PrescriptionOptimisticContext } from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreatePrescriptionRequest,
  PrescriptionListFilters,
  PrescriptionResponse,
  PrescriptionsQueryOptions,
  UpdatePrescriptionRequest
} from './types';

interface UpdatePrescriptionVariables {
  prescriptionId: string;
  body: UpdatePrescriptionRequest;
}

export const hooks = {
  useGetPrescriptions: (
    filters: PrescriptionListFilters,
    options?: PrescriptionsQueryOptions<
      Awaited<ReturnType<typeof functions.getPrescriptions>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getPrescriptions(filters),
      ...options
    });
  },

  useGetPrescription: (
    prescriptionId: string,
    options?: PrescriptionsQueryOptions<
      Awaited<ReturnType<typeof functions.getPrescription>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(prescriptionId),
      queryFn: () => functions.getPrescription(prescriptionId),
      enabled: !!prescriptionId,
      ...options
    });
  },

  useCreatePrescription: (
    callbacks?: MutationCallbacks<
      PrescriptionResponse,
      CreatePrescriptionRequest,
      PrescriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: (body: CreatePrescriptionRequest) =>
        functions.createPrescription(body),
      onMutate: (variables) =>
        onMutateCreatePrescription(queryClient, variables),
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorPrescription(queryClient, undefined, context);
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPrescription(queryClient);
        callbacks?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdatePrescription: (
    callbacks?: MutationCallbacks<
      PrescriptionResponse,
      UpdatePrescriptionVariables
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ prescriptionId, body }: UpdatePrescriptionVariables) =>
        functions.updatePrescription(prescriptionId, body),
      onMutate: ({ prescriptionId, body }) =>
        onMutateUpdatePrescription(queryClient, prescriptionId, body),
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorPrescription(
          queryClient,
          variables.prescriptionId,
          context as PrescriptionOptimisticContext | undefined
        );
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPrescription(queryClient, variables.prescriptionId);
        callbacks?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeletePrescription: (
    callbacks?: MutationCallbacks<{ success: true }, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: (prescriptionId: string) =>
        functions.deletePrescription(prescriptionId),
      onMutate: (prescriptionId) =>
        onMutateDeletePrescription(queryClient, prescriptionId),
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, prescriptionId, context) => {
        onErrorPrescription(
          queryClient,
          prescriptionId,
          context as PrescriptionOptimisticContext | undefined
        );
        callbacks?.onError?.(error, prescriptionId, context);
      },
      onSettled: (data, error, prescriptionId, context) => {
        onSettledPrescription(queryClient, prescriptionId);
        callbacks?.onSettled?.(data, error, prescriptionId, context);
      }
    });
  }
};
