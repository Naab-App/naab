import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticPrescriptionCreate,
  applyOptimisticPrescriptionDelete,
  applyOptimisticPrescriptionUpdate,
  keepOptimisticPrescriptionDelete,
  keepOptimisticPrescriptionUpdate,
  replaceOptimisticPrescriptionCreate
} from '@/lib/convex/data/prescriptions/optimistics';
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
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const PRESCRIPTION_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.prescriptions.listDetailedForPatient),
  getFunctionName(convexApi.prescriptions.get)
]);

function invalidatePrescriptionConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    PRESCRIPTION_CONVEX_QUERY_NAMES
  );
}

function refreshPrescriptionQueriesInBackground(queryClient: QueryClient) {
  void invalidatePrescriptionConvexQueries(queryClient);
}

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
    const queryClient = useQueryClient();
    const createPrescription = useConvexMutation(
      convexApi.prescriptions.create
    );

    return useConvexMutationRequest({
      mutation: async (body: CreatePrescriptionRequest) => {
        const optimisticPrescription = applyOptimisticPrescriptionCreate(
          queryClient,
          body
        );

        try {
          const data = await createPrescription(body);
          replaceOptimisticPrescriptionCreate(
            queryClient,
            optimisticPrescription,
            data
          );

          return data;
        } catch (error) {
          optimisticPrescription.rollback();
          refreshPrescriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPrescriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePrescription: (
    options?: MutationCallbacks<
      UpdatePrescriptionResponse,
      { prescriptionId: string; body: UpdatePrescriptionRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updatePrescription = useConvexMutation(
      convexApi.prescriptions.update
    );

    return useConvexMutationRequest({
      mutation: async ({ prescriptionId, body }) => {
        const optimisticPrescription = applyOptimisticPrescriptionUpdate(
          queryClient,
          prescriptionId,
          body
        );

        try {
          const data = await updatePrescription({
            prescriptionId,
            ...body
          });
          keepOptimisticPrescriptionUpdate(
            queryClient,
            optimisticPrescription,
            data
          );

          return data;
        } catch (error) {
          optimisticPrescription.rollback();
          refreshPrescriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPrescriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeletePrescription: (
    options?: MutationCallbacks<DeletePrescriptionResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deletePrescription = useConvexMutation(
      convexApi.prescriptions.remove
    );

    return useConvexMutationRequest({
      mutation: async (prescriptionId: string) => {
        const optimisticDelete = applyOptimisticPrescriptionDelete(
          queryClient,
          prescriptionId
        );

        try {
          const data = await deletePrescription({ prescriptionId });
          keepOptimisticPrescriptionDelete(queryClient, data);

          return data;
        } catch (error) {
          optimisticDelete.rollback();
          refreshPrescriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPrescriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const prescriptions = hooks;
