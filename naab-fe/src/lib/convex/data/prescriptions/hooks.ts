import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import type {
  CreatePrescriptionRequest,
  CreatePrescriptionResponse,
  DeletePrescriptionResponse,
  GetPrescriptionsQueryParams,
  PrescriptionsQueryOptions,
  UpdatePrescriptionRequest,
  UpdatePrescriptionResponse
} from '@/lib/convex/data/prescriptions/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetPrescriptions: (
    params?: GetPrescriptionsQueryParams,
    options?: PrescriptionsQueryOptions
  ) => {
    const isEnabled = !!params?.patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...prescriptionQueries.list(params, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetPrescription: (
    prescriptionId: string,
    options?: PrescriptionsQueryOptions
  ) => {
    const isEnabled = !!prescriptionId && (options?.enabled ?? true);
    const query = useQuery({
      ...prescriptionQueries.detail(prescriptionId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreatePrescription: (
    options?: MutationCallbacks<
      CreatePrescriptionResponse,
      CreatePrescriptionRequest,
      void
    >
  ) => {
    const createPrescription = useConvexMutation(
      convexApi.prescriptions.create
    );

    return useConvexMutationRequest({
      mutation: (body: CreatePrescriptionRequest) => createPrescription(body),
      ...options
    });
  },

  useUpdatePrescription: (
    options?: MutationCallbacks<
      UpdatePrescriptionResponse,
      { prescriptionId: string; body: UpdatePrescriptionRequest },
      void
    >
  ) => {
    const updatePrescription = useConvexMutation(
      convexApi.prescriptions.update
    );

    return useConvexMutationRequest({
      mutation: ({ prescriptionId, body }) =>
        updatePrescription({
          prescriptionId,
          ...body
        }),
      ...options
    });
  },

  useDeletePrescription: (
    options?: MutationCallbacks<DeletePrescriptionResponse, string, void>
  ) => {
    const deletePrescription = useConvexMutation(
      convexApi.prescriptions.remove
    );

    return useConvexMutationRequest({
      mutation: (prescriptionId: string) =>
        deletePrescription({ prescriptionId }),
      ...options
    });
  }
};

export const prescriptions = hooks;
