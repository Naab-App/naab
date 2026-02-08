import { dentistsKeys } from '@/api/dentists/keys';
import type {
  DentistListResponse,
  DentistSummaryListResponse
} from '@/api/dentists/types';
import { patientsKeys } from '@/api/patients/keys';
import type { PatientDentistsResponse } from '@/api/patients/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AppointmentOptimisticContext,
  onErrorAppointment,
  onSettledAppointment,
  savePatientAppointmentLists,
  saveTreatmentPlanDetails,
  updateTreatmentPlanAppointmentCache
} from './cache-utils';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import { keys, appointmentsKeys } from './keys';
import { functions } from './requests';
import type {
  AppointmentListResponse,
  AppointmentResponse,
  AppointmentsQueryOptions,
  CheckConflictRequest,
  CheckConflictResponse,
  CreateAppointmentRequest,
  CreateAppointmentResponse,
  GetAppointmentsQueryParams,
  UpdateAppointmentRequest,
  UpdateAppointmentResponse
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

type AppointmentOptimisticUpdateBody = Omit<
  UpdateAppointmentRequest,
  'startTime' | 'endTime'
> & {
  startTime?: string;
  endTime?: string;
};

function getAppointmentOptimisticUpdateBody(
  body: UpdateAppointmentRequest
): AppointmentOptimisticUpdateBody {
  const { startTime, endTime, ...rest } = body;
  return {
    ...rest,
    ...(startTime == null ? {} : { startTime }),
    ...(endTime == null ? {} : { endTime })
  };
}

function saveAllListQueries(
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

function updatePatientAppointmentLists(
  queryClient: ReturnType<typeof useQueryClient>,
  updater: (data: AppointmentListResponse) => AppointmentListResponse
): void {
  const queries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: patientsKeys.appointmentLists()
  });
  queries.forEach(([queryKey, data]) => {
    if (!data) return;
    queryClient.setQueryData(queryKey, updater(data));
  });
}

function updatePatientAppointmentListsByPatient(
  queryClient: ReturnType<typeof useQueryClient>,
  patientId: string,
  updater: (data: AppointmentListResponse) => AppointmentListResponse
): void {
  const queries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: patientsKeys.appointmentLists()
  });
  queries.forEach(([queryKey, data]) => {
    if (!data) return;
    const keyParts = queryKey as unknown[];
    const queryPatientId = keyParts[3];
    if (queryPatientId !== patientId) return;
    queryClient.setQueryData(queryKey, updater(data));
  });
}

function findAppointmentInLists(
  lists: Map<string, AppointmentListResponse>,
  appointmentId: string
): AppointmentListResponse['data'][number] | undefined {
  for (const data of lists.values()) {
    const found = data.data.find((item) => item.id === appointmentId);
    if (found) return found;
  }
  return undefined;
}

function findAppointmentInPatientLists(
  queryClient: ReturnType<typeof useQueryClient>,
  appointmentId: string
): AppointmentListResponse['data'][number] | undefined {
  const queries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: patientsKeys.appointmentLists()
  });
  for (const [, data] of queries) {
    const found = data?.data.find((item) => item.id === appointmentId);
    if (found) return found;
  }
  return undefined;
}

function findDentistFromCache(
  queryClient: ReturnType<typeof useQueryClient>,
  dentistId: string
): {
  id: string;
  memberId: string;
  userId: string;
  specialization?: string | null;
  user: { id: string; name: string; image?: string | null };
} | null {
  const listQueries = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });
  for (const [, data] of listQueries) {
    const dentist = data?.data.find((item) => item.id === dentistId);
    if (dentist && dentist.user) {
      return {
        id: dentist.id,
        memberId: dentist.memberId,
        userId: dentist.userId ?? '',
        specialization: dentist.specialization ?? null,
        user: {
          id: dentist.user.id,
          name: dentist.user.name,
          image: dentist.user.image ?? null
        }
      };
    }
  }
  const summaryQueries = queryClient.getQueriesData<DentistSummaryListResponse>(
    {
      queryKey: dentistsKeys.summaries()
    }
  );
  for (const [, data] of summaryQueries) {
    const dentist = data?.data.find((item) => item.id === dentistId);
    if (dentist) {
      return {
        id: dentist.id,
        memberId: dentist.memberId,
        userId: dentist.userId,
        specialization: dentist.specialization ?? null,
        user: {
          id: dentist.user.id,
          name: dentist.user.name,
          image: dentist.user.image ?? null
        }
      };
    }
  }
  return null;
}

function addPatientDentistToCache(
  queryClient: ReturnType<typeof useQueryClient>,
  patientId: string,
  dentistId: string
): void {
  const dentist = findDentistFromCache(queryClient, dentistId);
  if (!dentist) return;
  queryClient.setQueryData<PatientDentistsResponse>(
    patientsKeys.patientDentists(patientId),
    (old) => {
      const existing = old ?? [];
      if (existing.some((item) => item.id === dentist.id)) {
        return existing;
      }
      return [...existing, dentist];
    }
  );
}

export const hooks = {
  useGetAppointments: (
    params?: GetAppointmentsQueryParams,
    options?: AppointmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getAppointments>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getAppointments(params),
      ...options
    });
  },

  useGetAppointment: (
    appointmentId: string,
    options?: AppointmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getAppointment>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(appointmentId),
      queryFn: () => functions.getAppointment(appointmentId),
      enabled: !!appointmentId,
      ...options
    });
  },

  useCreateAppointment: (
    options?: MutationCallbacks<
      CreateAppointmentResponse,
      CreateAppointmentRequest,
      AppointmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CreateAppointmentResponse,
      Error,
      CreateAppointmentRequest,
      AppointmentOptimisticContext
    >({
      mutationKey: appointmentsKeys.create,
      mutationFn: functions.createAppointment,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: patientsKeys.appointmentLists()
        });
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientAppointmentLists =
          savePatientAppointmentLists(queryClient);
        const optimisticAppointment: AppointmentListResponse['data'][number] = {
          id: crypto.randomUUID(),
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          branchId: variables.branchId ?? null,
          treatmentPlanId: variables.treatmentPlanId ?? null,
          organizationId: '',
          title: variables.title ?? null,
          startTime: variables.startTime ?? new Date().toISOString(),
          endTime: variables.endTime ?? new Date().toISOString(),
          status: variables.status ?? 'scheduled',
          notes: variables.notes ?? null,
          cancellationReason: null,
          isReadOnly: false,
          readOnlyReasons: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: [optimisticAppointment, ...old.data],
              meta: {
                ...old.meta,
                total: old.meta.total + 1
              }
            };
          }
        );
        updatePatientAppointmentListsByPatient(
          queryClient,
          variables.patientId,
          (old) => ({
            ...old,
            data: [optimisticAppointment, ...old.data],
            meta: {
              ...old.meta,
              total: old.meta.total + 1
            }
          })
        );
        addPatientDentistToCache(
          queryClient,
          variables.patientId,
          variables.dentistId
        );
        return {
          previousDetail: undefined,
          previousLists,
          previousPatientAppointmentLists
        };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient);
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateAppointment: (
    options?: MutationCallbacks<
      UpdateAppointmentResponse,
      { appointmentId: string; body: UpdateAppointmentRequest },
      AppointmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      UpdateAppointmentResponse,
      Error,
      { appointmentId: string; body: UpdateAppointmentRequest },
      AppointmentOptimisticContext
    >({
      mutationKey: appointmentsKeys.update,
      mutationFn: ({ appointmentId, body }) =>
        functions.updateAppointment(appointmentId, body),
      onMutate: async ({ appointmentId, body }) => {
        await queryClient.cancelQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: patientsKeys.appointmentLists()
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.details()
        });
        const previousDetail = queryClient.getQueryData<AppointmentResponse>(
          appointmentsKeys.detail(appointmentId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientAppointmentLists =
          savePatientAppointmentLists(queryClient);
        const previousTreatmentPlanDetails = saveTreatmentPlanDetails(queryClient);
        const appointmentFromLists = findAppointmentInLists(
          previousLists,
          appointmentId
        );
        const appointmentFromPatientLists = findAppointmentInPatientLists(
          queryClient,
          appointmentId
        );
        const patientId =
          previousDetail?.patientId ??
          appointmentFromLists?.patientId ??
          appointmentFromPatientLists?.patientId;
        const treatmentPlanId =
          previousDetail?.treatmentPlanId ??
          appointmentFromLists?.treatmentPlanId ??
          appointmentFromPatientLists?.treatmentPlanId;
        if (previousDetail) {
          const optimisticBody = getAppointmentOptimisticUpdateBody(body);
          queryClient.setQueryData<AppointmentResponse>(
            appointmentsKeys.detail(appointmentId),
            {
              ...previousDetail,
              ...optimisticBody,
              updatedAt: new Date().toISOString()
            }
          );
        }
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            const optimisticBody = getAppointmentOptimisticUpdateBody(body);
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === appointmentId
                  ? {
                      ...item,
                      ...optimisticBody,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        updatePatientAppointmentLists(queryClient, (old) => {
          const optimisticBody = getAppointmentOptimisticUpdateBody(body);
          return {
            ...old,
            data: old.data.map((item) =>
              item.id === appointmentId
                ? {
                    ...item,
                    ...optimisticBody,
                    updatedAt: new Date().toISOString()
                  }
                : item
            )
          };
        });
        if (treatmentPlanId && (body.startTime || body.endTime || body.status)) {
          updateTreatmentPlanAppointmentCache(
            queryClient,
            appointmentId,
            treatmentPlanId,
            {
              startTime: body.startTime ?? undefined,
              endTime: body.endTime ?? undefined,
              status: body.status ?? undefined
            }
          );
        }
        if (patientId && body.dentistId) {
          addPatientDentistToCache(queryClient, patientId, body.dentistId);
        }
        return { previousDetail, previousLists, previousPatientAppointmentLists, previousTreatmentPlanDetails };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(queryClient, variables.appointmentId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient, variables.appointmentId);
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteAppointment: (
    options?: MutationCallbacks<void, string, AppointmentOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation<void, Error, string, AppointmentOptimisticContext>({
      mutationKey: appointmentsKeys.delete,
      mutationFn: async (appointmentId: string) => {
        await functions.deleteAppointment(appointmentId);
      },
      onMutate: async (appointmentId) => {
        await queryClient.cancelQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: patientsKeys.appointmentLists()
        });
        const previousDetail = queryClient.getQueryData<AppointmentResponse>(
          appointmentsKeys.detail(appointmentId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientAppointmentLists =
          savePatientAppointmentLists(queryClient);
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
        updatePatientAppointmentLists(queryClient, (old) => ({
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
        }));
        queryClient.removeQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        return { previousDetail, previousLists, previousPatientAppointmentLists };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient, variables);
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCheckConflict: () => {
    return useMutation<CheckConflictResponse, Error, CheckConflictRequest>({
      mutationKey: ['appointments', 'check-conflict'],
      mutationFn: functions.checkAppointmentConflict
    });
  }
};

export const appointments = hooks;
