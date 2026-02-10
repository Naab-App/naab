import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { invoicesKeys } from '@/api/invoices/keys';
import { visitsKeys } from '@/api/visits/keys';

import {
  onErrorPatient,
  onMutateCreatePatient,
  onMutateUpdatePatient,
  onSettledPatient,
  type PatientOptimisticContext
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
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<PatientListResponse>
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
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
      ...options
    });
  },

  useInfinitePatientsSummary: (
    search: string,
    options?: { enabled?: boolean }
  ) => {
    return useInfiniteQuery({
      queryKey: keys.infiniteSummary(search),
      queryFn: ({ pageParam }) =>
        functions.getPatientsSummary({ search, page: pageParam, limit: 10 }),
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
    type Variables = { patientId: string; body: UpdatePatientRequest };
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
        queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: visitsKeys.byDateRange() });
        queryClient.invalidateQueries({ queryKey: visitsKeys.byDate() });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSettled?.(data, error, patientId, context);
      },
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
      }
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.restore,
      mutationFn: (patientId: string) => functions.restorePatient(patientId),
      onMutate: async (patientId) => {
        await options?.onMutate?.(patientId);
        return undefined;
      },
      onError: (error, patientId, context) => {
        options?.onError?.(error, patientId, context);
      },
      onSettled: (data, error, patientId, context) => {
        onSettledPatient(queryClient, patientId);
        queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: visitsKeys.byDateRange() });
        queryClient.invalidateQueries({ queryKey: visitsKeys.byDate() });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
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
      onSettled: (_data, _error, patientId) => {
        queryClient.invalidateQueries({ queryKey: keys.detail(patientId) });
      },
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        options?.onError?.(error, patientId, context);
      }
    });
  }
};

export const patients = hooks;
