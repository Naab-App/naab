import { appointmentsKeys } from '@/api/appointments/keys';
import type { AppointmentListResponse } from '@/api/appointments/types';
import { invoicesKeys } from '@/api/invoices/keys';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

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
  CreatePatientAppointmentRequest,
  CreatePatientAppointmentResponse,
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  PatientDentistsResponse,
  PatientListResponse,
  PatientAppointmentsResponse,
  PatientResponse,
  PatientSummaryListResponse,
  PatientsQueryOptions,
  RestorePatientResponse,
  ToothHistoryResponse,
  UpdatePatientAppointmentRequest,
  UpdatePatientAppointmentResponse,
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

interface AppointmentOptimisticContext {
  previousAppointmentsLists: Map<string, AppointmentListResponse>;
  tempId: string;
}

function saveAllAppointmentListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, AppointmentListResponse> {
  const allListQueries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: appointmentsKeys.lists()
  });
  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as AppointmentListResponse
      ])
  );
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
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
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
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        options?.onSettled?.(data, error, patientId, context);
      },
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
      }
    });
  },
  useGetPatientAppointments: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams,
    options?: PatientsQueryOptions<PatientAppointmentsResponse>
  ) => {
    return useQuery({
      queryKey: keys.appointmentList(patientId, params),
      queryFn: () => functions.getPatientAppointments(patientId, params),
      enabled: !!patientId,
      ...options
    });
  },

  useCreatePatientAppointment: <TContext = unknown>(
    options?: MutationCallbacks<
      CreatePatientAppointmentResponse,
      CreatePatientAppointmentRequest,
      TContext & AppointmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.appointmentCreate,
      mutationFn: functions.createPatientAppointment,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousAppointmentsLists =
          saveAllAppointmentListQueries(queryClient);
        const tempId = crypto.randomUUID();
        const nowIso = new Date().toISOString();
        const optimisticAppointment: AppointmentListResponse['data'][number] = {
          id: tempId,
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          branchId: variables.branchId ?? null,
          treatmentPlanId: variables.treatmentPlanId ?? null,
          organizationId: '',
          title: variables.title ?? null,
          startTime: variables.startTime ?? nowIso,
          endTime: variables.endTime ?? nowIso,
          status: variables.status ?? 'scheduled',
          notes: variables.notes ?? null,
          cancellationReason: null,
          isReadOnly: false,
          readOnlyReasons: [],
          createdAt: nowIso,
          updatedAt: nowIso
        };
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: [optimisticAppointment, ...old.data],
              meta: { ...old.meta, total: old.meta.total + 1 }
            };
          }
        );
        const userContext = await options?.onMutate?.(variables);
        return {
          ...userContext,
          previousAppointmentsLists,
          tempId
        } as TContext & AppointmentOptimisticContext;
      },
      onError: (error, variables, context) => {
        if (context?.previousAppointmentsLists) {
          context.previousAppointmentsLists.forEach((data, keyStr) => {
            const key = JSON.parse(keyStr) as readonly unknown[];
            queryClient.setQueryData(key, data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          queryClient.setQueriesData<AppointmentListResponse>(
            { queryKey: appointmentsKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((item) =>
                  item.id === context.tempId
                    ? { ...item, ...data, id: data.id }
                    : item
                )
              };
            }
          );
        }
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: keys.appointments()
        });
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdatePatientAppointment: <TContext = unknown>(
    options?: MutationCallbacks<
      UpdatePatientAppointmentResponse,
      { appointmentId: string; body: UpdatePatientAppointmentRequest },
      TContext & Omit<AppointmentOptimisticContext, 'tempId'>
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.appointmentUpdate,
      mutationFn: ({
        appointmentId,
        body
      }: {
        appointmentId: string;
        body: UpdatePatientAppointmentRequest;
      }) => functions.updatePatientAppointment(appointmentId, body),
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousAppointmentsLists =
          saveAllAppointmentListQueries(queryClient);
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === variables.appointmentId
                  ? ({
                      ...item,
                      ...variables.body,
                      updatedAt: new Date().toISOString()
                    } as AppointmentListResponse['data'][number])
                  : item
              )
            };
          }
        );
        const userContext = await options?.onMutate?.(variables);
        return { ...userContext, previousAppointmentsLists } as TContext &
          Omit<AppointmentOptimisticContext, 'tempId'>;
      },
      onError: (error, variables, context) => {
        if (context?.previousAppointmentsLists) {
          context.previousAppointmentsLists.forEach((data, keyStr) => {
            const key = JSON.parse(keyStr) as readonly unknown[];
            queryClient.setQueryData(key, data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === variables.appointmentId
                  ? { ...item, ...data }
                  : item
              )
            };
          }
        );
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: keys.appointments()
        });
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeletePatientAppointment: (
    options?: MutationCallbacks<
      void,
      string,
      Omit<AppointmentOptimisticContext, 'tempId'>
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.appointmentDelete,
      mutationFn: async (appointmentId: string) => {
        await functions.deletePatientAppointment(appointmentId);
      },
      onMutate: async (appointmentId) => {
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousAppointmentsLists =
          saveAllAppointmentListQueries(queryClient);
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === appointmentId
                  ? {
                      ...item,
                      status: 'cancelled',
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        const userContext = await options?.onMutate?.(appointmentId);
        return {
          ...userContext,
          previousAppointmentsLists
        } as Omit<AppointmentOptimisticContext, 'tempId'>;
      },
      onError: (error, variables, context) => {
        if (context?.previousAppointmentsLists) {
          context.previousAppointmentsLists.forEach((data, keyStr) => {
            const key = JSON.parse(keyStr) as readonly unknown[];
            queryClient.setQueryData(key, data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: keys.appointments()
        });
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
        options?.onSettled?.(data, error, variables, context);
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
  }
};

export const patients = hooks;
