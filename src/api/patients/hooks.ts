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
  deletePatientFn,
  getPatientFn,
  getPatientsFn,
  getPatientsSummaryFn,
  updatePatientFn
} from './requests';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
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
  }
};


