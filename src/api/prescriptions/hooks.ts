import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  invalidatePrescriptionDomain,
  invalidatePrescriptionLists
} from './cache-utils';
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
      CreatePrescriptionRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: (body: CreatePrescriptionRequest) =>
        functions.createPrescription(body),
      onSuccess: (data, variables, context) => {
        invalidatePrescriptionLists(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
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
      onSuccess: (data, variables, context) => {
        invalidatePrescriptionDomain(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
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
      onSuccess: (data, variables, context) => {
        invalidatePrescriptionLists(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
    });
  }
};
