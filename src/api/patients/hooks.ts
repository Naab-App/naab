import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { patientsKeys } from './keys';
import {
  createPatientFn,
  createPatientAppointmentFn,
  deletePatientAppointmentFn,
  deletePatientFn,
  getPatientFn,
  getPatientAppointmentsFn,
  getPatientsFn,
  getPatientsSummaryFn,
  updatePatientAppointmentFn,
  updatePatientFn
} from './requests';
import type {
  CreatePatientAppointmentRequest,
  CreatePatientAppointmentResponse,
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  UpdatePatientAppointmentRequest,
  UpdatePatientAppointmentResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';

export const patients = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getPatientsFn>>, Error>
  ) => {
    return useQuery({
      queryKey: patientsKeys.list(params),
      queryFn: () => getPatientsFn(params),
      ...options
    });
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getPatientsSummaryFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: patientsKeys.summary(params),
      queryFn: () => getPatientsSummaryFn(params),
      ...options
    });
  },

  useGetPatient: (
    patientId: string,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getPatientFn>>, Error>
  ) => {
    return useQuery({
      queryKey: patientsKeys.detail(patientId),
      queryFn: () => getPatientFn(patientId),
      enabled: !!patientId,
      ...options
    });
  },

  useCreatePatient: (
    options?: UseMutationOptions<
      CreatePatientResponse,
      Error,
      CreatePatientRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.create,
      mutationFn: createPatientFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: patientsKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdatePatient: (
    options?: UseMutationOptions<
      UpdatePatientResponse,
      Error,
      { patientId: string; body: UpdatePatientRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.update,
      mutationFn: ({ patientId, body }) => updatePatientFn(patientId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: patientsKeys.all });
        queryClient.invalidateQueries({
          queryKey: patientsKeys.detail(variables.patientId)
        });
        queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeletePatient: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.delete,
      mutationFn: async (patientId: string) => {
        await deletePatientFn(patientId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: patientsKeys.all });
        queryClient.removeQueries({ queryKey: patientsKeys.detail(variables) });
        queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useGetPatientAppointments: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getPatientAppointmentsFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: patientsKeys.appointmentList(patientId, params),
      queryFn: () => getPatientAppointmentsFn(patientId, params),
      enabled: !!patientId,
      ...options
    });
  },

  useCreatePatientAppointment: (
    options?: UseMutationOptions<
      CreatePatientAppointmentResponse,
      Error,
      CreatePatientAppointmentRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.appointmentCreate,
      mutationFn: createPatientAppointmentFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdatePatientAppointment: (
    options?: UseMutationOptions<
      UpdatePatientAppointmentResponse,
      Error,
      { appointmentId: string; body: UpdatePatientAppointmentRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.appointmentUpdate,
      mutationFn: ({ appointmentId, body }) =>
        updatePatientAppointmentFn(appointmentId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeletePatientAppointment: (
    options?: UseMutationOptions<void, Error, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.appointmentDelete,
      mutationFn: async (appointmentId: string) => {
        await deletePatientAppointmentFn(appointmentId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};


