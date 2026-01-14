import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AppointmentOptimisticContext,
  onErrorAppointment,
  onSettledAppointment
} from './cache-utils';
import { appointmentsKeys } from './keys';
import {
  createAppointmentFn,
  deleteAppointmentFn,
  getAppointmentFn,
  getAppointmentsFn,
  updateAppointmentFn
} from './requests';
import type {
  AppointmentListResponse,
  AppointmentResponse,
  AppointmentsQueryOptions,
  CreateAppointmentRequest,
  CreateAppointmentResponse,
  GetAppointmentsQueryParams,
  UpdateAppointmentRequest,
  UpdateAppointmentResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (variables: TVariables) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (data: TData, variables: TVariables, context: TContext | undefined) => void;
  onError?: (error: Error, variables: TVariables, context: TContext | undefined) => void;
  onSettled?: (data: TData | undefined, error: Error | null, variables: TVariables, context: TContext | undefined) => void;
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

export const appointments = {
  useGetAppointments: (
    params?: GetAppointmentsQueryParams,
    options?: AppointmentsQueryOptions<
      Awaited<ReturnType<typeof getAppointmentsFn>>
    >
  ) => {
    return useQuery({
      queryKey: appointmentsKeys.list(params),
      queryFn: () => getAppointmentsFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetAppointment: (
    appointmentId: string,
    options?: AppointmentsQueryOptions<
      Awaited<ReturnType<typeof getAppointmentFn>>
    >
  ) => {
    return useQuery({
      queryKey: appointmentsKeys.detail(appointmentId),
      queryFn: () => getAppointmentFn(appointmentId),
      enabled: !!appointmentId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreateAppointment: (
    options?: MutationCallbacks<CreateAppointmentResponse, CreateAppointmentRequest, AppointmentOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CreateAppointmentResponse,
      Error,
      CreateAppointmentRequest,
      AppointmentOptimisticContext
    >({
      mutationKey: appointmentsKeys.create,
      mutationFn: createAppointmentFn,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousLists = saveAllListQueries(queryClient);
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
        return { previousDetail: undefined, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateAppointment: (
    options?: MutationCallbacks<UpdateAppointmentResponse, { appointmentId: string; body: UpdateAppointmentRequest }, AppointmentOptimisticContext>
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
        updateAppointmentFn(appointmentId, body),
      onMutate: async ({ appointmentId, body }) => {
        await queryClient.cancelQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousDetail = queryClient.getQueryData<AppointmentResponse>(
          appointmentsKeys.detail(appointmentId)
        );
        const previousLists = saveAllListQueries(queryClient);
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
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(
          queryClient,
          variables.appointmentId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient, variables.appointmentId);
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
        await deleteAppointmentFn(appointmentId);
      },
      onMutate: async (appointmentId) => {
        await queryClient.cancelQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        await queryClient.cancelQueries({ queryKey: appointmentsKeys.lists() });
        const previousDetail = queryClient.getQueryData<AppointmentResponse>(
          appointmentsKeys.detail(appointmentId)
        );
        const previousLists = saveAllListQueries(queryClient);
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.filter((item) => item.id !== appointmentId),
              meta: {
                ...old.meta,
                total: Math.max(0, old.meta.total - 1)
              }
            };
          }
        );
        queryClient.removeQueries({
          queryKey: appointmentsKeys.detail(appointmentId)
        });
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorAppointment(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledAppointment(queryClient, variables);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
