import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type PatientOptimisticContext,
  onErrorPatient,
  onMutateCreatePatient,
  onMutateDeletePatient,
  onMutateUpdatePatient,
  onSettledPatient
} from './cache-utils';
import { patientsKeys } from './keys';
import {
  createPatientAppointmentFn,
  createPatientFn,
  deletePatientAppointmentFn,
  deletePatientFn,
  getPatientAppointmentsFn,
  getPatientFn,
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
  PatientsQueryOptions,
  UpdatePatientAppointmentRequest,
  UpdatePatientAppointmentResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const patients = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<Awaited<ReturnType<typeof getPatientsFn>>>
  ) => {
    return useQuery({
      queryKey: patientsKeys.list(params),
      queryFn: () => getPatientsFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions<
      Awaited<ReturnType<typeof getPatientsSummaryFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientsKeys.summary(params),
      queryFn: () => getPatientsSummaryFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetPatient: (
    patientId: string,
    options?: PatientsQueryOptions<Awaited<ReturnType<typeof getPatientFn>>>
  ) => {
    return useQuery({
      queryKey: patientsKeys.detail(patientId),
      queryFn: () => getPatientFn(patientId),
      enabled: !!patientId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreatePatient: (
    options?: UseMutationOptions<
      CreatePatientResponse,
      Error,
      CreatePatientRequest,
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.create,
      mutationFn: createPatientFn,
      onMutate: async (newPatient, mutationCtx) => {
        const context = await onMutateCreatePatient(queryClient, newPatient);
        await options?.onMutate?.(newPatient, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorPatient(queryClient, undefined, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledPatient(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useUpdatePatient: (
    options?: UseMutationOptions<
      UpdatePatientResponse,
      Error,
      { patientId: string; body: UpdatePatientRequest },
      PatientOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    type Variables = { patientId: string; body: UpdatePatientRequest };
    
    return useMutation({
      mutationKey: patientsKeys.update,
      mutationFn: ({ patientId, body }: Variables) => updatePatientFn(patientId, body),
      onMutate: async (variables: Variables, mutationCtx) => {
        const context = await onMutateUpdatePatient(
          queryClient,
          variables.patientId,
          variables.body
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorPatient(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledPatient(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useDeletePatient: (
    options?: UseMutationOptions<void, Error, string, PatientOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.delete,
      mutationFn: async (patientId: string) => {
        await deletePatientFn(patientId);
      },
      onMutate: async (patientId, mutationCtx) => {
        const context = await onMutateDeletePatient(queryClient, patientId);
        await options?.onMutate?.(patientId, mutationCtx);
        return context;
      },
      onError: (error, patientId, context, mutationCtx) => {
        onErrorPatient(queryClient, patientId, context);
        options?.onError?.(error, patientId, context, mutationCtx);
      },
      onSettled: (data, error, patientId, context, mutationCtx) => {
        onSettledPatient(queryClient, patientId);
        queryClient.removeQueries({ queryKey: patientsKeys.detail(patientId) });
        options?.onSettled?.(data, error, patientId, context, mutationCtx);
      },
      onSuccess: (data, patientId, context, mutationCtx) => {
        options?.onSuccess?.(data, patientId, context, mutationCtx);
      }
    });
  },
  useGetPatientAppointments: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams,
    options?: PatientsQueryOptions<
      Awaited<ReturnType<typeof getPatientAppointmentsFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientsKeys.appointmentList(patientId, params),
      queryFn: () => getPatientAppointmentsFn(patientId, params),
      enabled: !!patientId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreatePatientAppointment: <TContext = unknown>(
    options?: UseMutationOptions<
      CreatePatientAppointmentResponse,
      Error,
      CreatePatientAppointmentRequest,
      TContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.appointmentCreate,
      mutationFn: createPatientAppointmentFn,
      ...options,
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useUpdatePatientAppointment: <TContext = unknown>(
    options?: UseMutationOptions<
      UpdatePatientAppointmentResponse,
      Error,
      { appointmentId: string; body: UpdatePatientAppointmentRequest },
      TContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientsKeys.appointmentUpdate,
      mutationFn: ({ appointmentId, body }) =>
        updatePatientAppointmentFn(appointmentId, body),
      ...options,
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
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
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientsKeys.appointments()
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  }
};
