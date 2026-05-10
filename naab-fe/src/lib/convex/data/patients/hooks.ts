import { api as convexApi } from '@/lib/convex/api';
import {
  removeEntityFromConvexListQueries,
  syncEntityInConvexListQueries
} from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  DeletePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  PatientResponse,
  PatientsQueryOptions,
  RefundPatientBalanceRequest,
  RefundPatientBalanceResponse,
  RegenerateLinkResponse,
  RestorePatientResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from '@/lib/convex/data/patients/types';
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

const PATIENT_QUERY_NAMES = new Set([
  getFunctionName(convexApi.patients.list),
  getFunctionName(convexApi.patients.get),
  getFunctionName(convexApi.patients.getSummary)
]);
const PATIENT_LIST_QUERY_NAME = getFunctionName(convexApi.patients.list);

export function isPatientConvexQueryKey(queryKey: readonly unknown[]): boolean {
  return (
    queryKey[0] === 'convexQuery' &&
    typeof queryKey[1] === 'string' &&
    PATIENT_QUERY_NAMES.has(queryKey[1])
  );
}

function invalidatePatientConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => isPatientConvexQueryKey(query.queryKey)
  });
}

function refreshPatientQueriesInBackground(queryClient: QueryClient) {
  void invalidatePatientConvexQueries(queryClient);
}

function syncPatientToCache(
  queryClient: QueryClient,
  patient: PatientResponse
) {
  queryClient.setQueryData(patientQueries.detail(patient.id).queryKey, patient);
  syncEntityInConvexListQueries<PatientResponse>(
    queryClient,
    PATIENT_LIST_QUERY_NAME,
    patient
  );
}

function removePatientFromCache(queryClient: QueryClient, patientId: string) {
  queryClient.removeQueries({
    queryKey: patientQueries.detail(patientId).queryKey,
    exact: true
  });
  removeEntityFromConvexListQueries<PatientResponse>(
    queryClient,
    PATIENT_LIST_QUERY_NAME,
    patientId
  );
}

export const hooks = {
  useGetPatient: (patientId: string, options?: PatientsQueryOptions) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientQueries.detail(patientId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const query = useQuery({
      ...patientQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const query = useQuery({
      ...patientQueries.summary(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions
  ) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientQueries.dentists(patientId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createPatient = useConvexMutation(convexApi.patients.create);

    return useConvexMutationRequest({
      mutation: (body: CreatePatientRequest) => createPatient(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientToCache(queryClient, data);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      { patientId: string; body: UpdatePatientRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updatePatient = useConvexMutation(convexApi.patients.update);

    return useConvexMutationRequest({
      mutation: ({ patientId, body }) =>
        updatePatient({
          patientId,
          ...body
        }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientToCache(queryClient, data);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeletePatient: (
    options?: MutationCallbacks<DeletePatientResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deletePatient = useConvexMutation(convexApi.patients.remove);

    return useConvexMutationRequest({
      mutation: (patientId: string) => deletePatient({ patientId }),
      ...options,
      onSuccess: async (data, variables, context) => {
        removePatientFromCache(queryClient, data.patientId);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const restorePatient = useConvexMutation(convexApi.patients.restore);

    return useConvexMutationRequest({
      mutation: (patientId: string) => restorePatient({ patientId }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientToCache(queryClient, data);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRefundPatientBalance: (
    options?: MutationCallbacks<
      RefundPatientBalanceResponse,
      { patientId: string; body: RefundPatientBalanceRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const refundPatientBalance = useConvexMutation(
      convexApi.patients.refundBalance
    );

    return useConvexMutationRequest({
      mutation: ({ patientId, body }) =>
        refundPatientBalance({
          patientId,
          amount: body.amount
        }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientToCache(queryClient, data);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    const regenerateLink = useConvexMutation(convexApi.patients.regenerateLink);

    return useConvexMutationRequest<
      RegenerateLinkResponse,
      Error,
      string,
      undefined
    >({
      mutation: (patientId: string) => regenerateLink({ patientId }),
      ...options
    });
  }
};

export const patients = hooks;
