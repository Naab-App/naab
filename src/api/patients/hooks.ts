import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type {
  IdBodyMutationVariables,
  MutationCallbacks
} from '../common/types';
import {
  PATIENTS_QUERY_GC_TIME,
  PATIENTS_QUERY_STALE_TIME
} from './cache-policy';
import {
  type PatientOptimisticContext,
  onErrorPatient,
  onMutateCreatePatient,
  onMutateUpdatePatient,
  onSettledPatient,
  setPatientCreatedFromResponse,
  setPatientFromResponse
} from './cache-utils';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  PatientDentistsResponse,
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse,
  PatientsQueryOptions,
  RegenerateLinkResponse,
  RestorePatientResponse,
  ToothHistoryResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';

type UpdatePatientVariables = IdBodyMutationVariables<
  'patientId',
  UpdatePatientRequest
>;

export const hooks = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<PatientListResponse>
  ) => {
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions<PatientSummaryListResponse>
  ) => {
    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      ...options
    });
  },

  useInfinitePatientsSummary: (
    search: string,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const limit = options?.limit ?? 10;

    return useInfiniteQuery({
      ...queryOptions.infiniteSummary({ search, limit }),
      enabled: options?.enabled ?? search.length >= 3
    });
  },

  useGetPatient: (
    patientId: string,
    options?: PatientsQueryOptions<PatientResponse>
  ) => {
    return useQuery({
      queryKey: keys.detail(patientId),
      queryFn: () => functions.getPatient(patientId),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      enabled: !!patientId,
      ...options
    });
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions<PatientDentistsResponse>
  ) => {
    return useQuery({
      queryKey: keys.patientDentists(patientId),
      queryFn: () => functions.getPatientDentists(patientId),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: !!patientId,
      ...options
    });
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createPatient,
      onMutate: async (newPatient) => {
        const context = await onMutateCreatePatient(queryClient, newPatient);
        await options?.onMutate?.(newPatient);

        return context;
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          setPatientCreatedFromResponse(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorPatient(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      UpdatePatientVariables,
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ patientId, body }: UpdatePatientVariables) =>
        functions.updatePatient(patientId, body),
      onMutate: async (variables: UpdatePatientVariables) => {
        const context = await onMutateUpdatePatient(
          queryClient,
          variables.patientId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        setPatientFromResponse?.(queryClient, variables.patientId, data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorPatient(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeletePatient: (
    options?: MutationCallbacks<void, string, PatientOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (patientId: string) => {
        await functions.deletePatient(patientId);
      },
      onMutate: async (patientId) => {
        const context = await onMutateUpdatePatient(queryClient, patientId, {
          isActive: false
        });
        await options?.onMutate?.(patientId);

        return context;
      },
      onSuccess: (data, patientId, context) => {
        queryClient.removeQueries({ queryKey: keys.detail(patientId) });
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        onErrorPatient(queryClient, patientId, context);
        options?.onError?.(error, patientId, context);
      },
      onSettled: (_data, _error, patientId) => {
        onSettledPatient(queryClient, patientId);
      }
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<
      RestorePatientResponse,
      string,
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.restore,
      mutationFn: (patientId: string) => functions.restorePatient(patientId),
      onMutate: async (patientId) => {
        const context = await onMutateUpdatePatient(queryClient, patientId, {
          isActive: true
        });
        await options?.onMutate?.(patientId);

        return context;
      },
      onSuccess: (data, patientId, context) => {
        setPatientFromResponse(queryClient, patientId, data);
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        onErrorPatient(queryClient, patientId, context);
        options?.onError?.(error, patientId, context);
      },
      onSettled: (_data, _error, patientId) => {
        onSettledPatient(queryClient, patientId);
      }
    });
  },

  useGetToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams,
    options?: PatientsQueryOptions<ToothHistoryResponse>
  ) => {
    return useQuery({
      queryKey: keys.patientToothHistory(patientId, params),
      queryFn: () => functions.getToothHistory(patientId, params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: !!patientId,
      ...options
    });
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<RegenerateLinkResponse, Error, string, undefined>({
      mutationFn: (patientId: string) => functions.regenerateLink(patientId),
      onMutate: options?.onMutate,
      onSuccess: (data, patientId, context) => {
        queryClient.setQueryData<PatientResponse>(
          keys.detail(patientId),
          (old) => {
            if (!old) return old;

            return {
              ...old,
              linkCode: data.linkCode,
              linkToken: data.linkToken
            };
          }
        );
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        options?.onError?.(error, patientId, context);
      }
    });
  }
};

export const patients = hooks;
