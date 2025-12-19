import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { appointmentsKeys } from './keys';
import {
  createAppointmentFn,
  deleteAppointmentFn,
  getAppointmentFn,
  getAppointmentsFn,
  updateAppointmentFn
} from './requests';
import type {
  CreateAppointmentRequest,
  CreateAppointmentResponse,
  GetAppointmentsQueryParams,
  UpdateAppointmentRequest,
  UpdateAppointmentResponse
} from './types';

export const appointments = {
  useGetAppointments: (
    params?: GetAppointmentsQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getAppointmentsFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: appointmentsKeys.list(params),
      queryFn: () => getAppointmentsFn(params),
      ...options
    });
  },

  useGetAppointment: (
    appointmentId: string,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getAppointmentFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: appointmentsKeys.detail(appointmentId),
      queryFn: () => getAppointmentFn(appointmentId),
      enabled: !!appointmentId,
      ...options
    });
  },

  useCreateAppointment: (
    options?: UseMutationOptions<
      CreateAppointmentResponse,
      Error,
      CreateAppointmentRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: appointmentsKeys.create,
      mutationFn: createAppointmentFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateAppointment: (
    options?: UseMutationOptions<
      UpdateAppointmentResponse,
      Error,
      { appointmentId: string; body: UpdateAppointmentRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: appointmentsKeys.update,
      mutationFn: ({ appointmentId, body }) =>
        updateAppointmentFn(appointmentId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
        queryClient.invalidateQueries({
          queryKey: appointmentsKeys.detail(variables.appointmentId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteAppointment: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: appointmentsKeys.delete,
      mutationFn: async (appointmentId: string) => {
        await deleteAppointmentFn(appointmentId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
        queryClient.removeQueries({
          queryKey: appointmentsKeys.detail(variables)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};
