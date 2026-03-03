import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import type { MutationCallbacks } from '../common/types';
import {
  type PatientOptimisticContext,
  onErrorPatient,
  onMutateCreatePatient,
  onMutateUpdatePatient,
  onSettledPatient
} from './cache-utils';
import { keys } from './keys';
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

export const hooks = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<PatientListResponse>
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      ...options
    });
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions<PatientSummaryListResponse>
  ) => {
    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      ...options
    });
  },

  useInfinitePatientsSummary: (
    search: string,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const limit = options?.limit ?? 10;

    return useInfiniteQuery({
      queryKey: keys.infiniteSummary({ search, limit }),
      queryFn: ({ pageParam }) =>
        functions.getPatientsSummary({
          search: search || undefined,
          page: pageParam,
          limit
        }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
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
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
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
      onError: (error, variables, context) => {
        onErrorPatient(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatient(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      { patientId: string; body: UpdatePatientRequest },
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      patientId: string;
      body: UpdatePatientRequest;
    }

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ patientId, body }: Variables) =>
        functions.updatePatient(patientId, body),
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdatePatient(
          queryClient,
          variables.patientId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorPatient(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatient(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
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
      onError: (error, patientId, context) => {
        onErrorPatient(queryClient, patientId, context);
        options?.onError?.(error, patientId, context);
      },
      onSettled: (data, error, patientId, context) => {
        onSettledPatient(queryClient, patientId);
        queryClient.removeQueries({ queryKey: keys.detail(patientId) });
        options?.onSettled?.(data, error, patientId, context);
      },
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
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
      onError: (error, patientId, context) => {
        onErrorPatient(queryClient, patientId, context);
        options?.onError?.(error, patientId, context);
      },
      onSettled: (data, error, patientId, context) => {
        onSettledPatient(queryClient, patientId);
        options?.onSettled?.(data, error, patientId, context);
      },
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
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
      },
      onSettled: (data, error, patientId, context) => {
        options?.onSettled?.(data, error, patientId, context);
      }
    });
  }
};

export const patients = hooks;
