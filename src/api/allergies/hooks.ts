import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { onSettledAllergy, onSettledPatientAllergy } from './cache-utils';
import { allergiesKeys } from './keys';
import { functions } from './requests';
import type {
  AllergiesQueryOptions,
  AllergyListResponse,
  AllergyResponse,
  AssignPatientAllergiesRequest,
  CreateAllergyRequest,
  GetAllergiesQueryParams,
  PatientAllergiesResponse,
  UpdateAllergyRequest
} from './types';

export const hooks = {
  useGetAllergies: (
    params?: GetAllergiesQueryParams,
    options?: AllergiesQueryOptions<AllergyListResponse>
  ) => {
    return useQuery({
      queryKey: allergiesKeys.list(params),
      queryFn: () => functions.getAllergies(params),
      ...options
    });
  },

  useGetPatientAllergies: (
    patientId: string,
    options?: AllergiesQueryOptions<PatientAllergiesResponse>
  ) => {
    return useQuery({
      queryKey: allergiesKeys.patientAllergyList(patientId),
      queryFn: () => functions.getPatientAllergies(patientId),
      enabled: !!patientId,
      ...options
    });
  },

  useCreateAllergy: (
    options?: UseMutationOptions<AllergyResponse, Error, CreateAllergyRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: allergiesKeys.create,
      mutationFn: functions.createAllergy,
      ...options,
      onSuccess: (data, variables, context, mutationContext) => {
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useUpdateAllergy: (
    options?: UseMutationOptions<
      AllergyResponse,
      Error,
      { allergyId: string; body: UpdateAllergyRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: allergiesKeys.update,
      mutationFn: ({ allergyId, body }) =>
        functions.updateAllergy(allergyId, body),
      ...options,
      onSuccess: (data, variables, context, mutationContext) => {
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useDeleteAllergy: (options?: UseMutationOptions<unknown, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: allergiesKeys.delete,
      mutationFn: async (allergyId: string) => {
        await functions.deleteAllergy(allergyId);
      },
      ...options,
      onSuccess: (data, allergyId, context, mutationContext) => {
        options?.onSuccess?.(data, allergyId, context, mutationContext);
      },
      onSettled: (data, error, allergyId, context, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(data, error, allergyId, context, mutationContext);
      }
    });
  },

  useAssignPatientAllergies: (
    options?: UseMutationOptions<
      PatientAllergiesResponse,
      Error,
      { patientId: string; body: AssignPatientAllergiesRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: allergiesKeys.assign,
      mutationFn: ({ patientId, body }) =>
        functions.assignPatientAllergies(patientId, body),
      ...options,
      onSuccess: (data, variables, context, mutationContext) => {
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        onSettledAllergy(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useRemovePatientAllergy: (
    options?: UseMutationOptions<
      void,
      Error,
      { patientId: string; allergyId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: allergiesKeys.remove,
      mutationFn: async ({ patientId, allergyId }) => {
        await functions.removePatientAllergy(patientId, allergyId);
      },
      ...options,
      onSuccess: (data, variables, context, mutationContext) => {
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  }
};
