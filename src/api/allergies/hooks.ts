import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import {
  type AllergyOptimisticContext,
  type PatientAllergyOptimisticContext,
  onErrorAllergy,
  onErrorPatientAllergy,
  onMutateAssignPatientAllergies,
  onMutateCreateAllergy,
  onMutateDeleteAllergy,
  onMutateRemovePatientAllergy,
  onMutateUpdateAllergy,
  onSettledAllergy,
  onSettledPatientAllergy
} from './cache-utils';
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
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG,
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
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!patientId,
      ...options
    });
  },

  useCreateAllergy: (
    options?: UseMutationOptions<
      AllergyResponse,
      Error,
      CreateAllergyRequest,
      AllergyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      AllergyResponse,
      Error,
      CreateAllergyRequest,
      AllergyOptimisticContext
    >({
      mutationKey: allergiesKeys.create,
      mutationFn: functions.createAllergy,
      ...options,
      onMutate: (variables) => onMutateCreateAllergy(queryClient, variables),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorAllergy(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useUpdateAllergy: (
    options?: UseMutationOptions<
      AllergyResponse,
      Error,
      { allergyId: string; body: UpdateAllergyRequest },
      AllergyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      AllergyResponse,
      Error,
      { allergyId: string; body: UpdateAllergyRequest },
      AllergyOptimisticContext
    >({
      mutationKey: allergiesKeys.update,
      mutationFn: ({ allergyId, body }) =>
        functions.updateAllergy(allergyId, body),
      ...options,
      onMutate: ({ allergyId, body }) =>
        onMutateUpdateAllergy(queryClient, allergyId, body),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorAllergy(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useDeleteAllergy: (
    options?: UseMutationOptions<
      unknown,
      Error,
      string,
      AllergyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<unknown, Error, string, AllergyOptimisticContext>({
      mutationKey: allergiesKeys.delete,
      mutationFn: async (allergyId: string) => {
        await functions.deleteAllergy(allergyId);
      },
      ...options,
      onMutate: (allergyId) => onMutateDeleteAllergy(queryClient, allergyId),
      onSuccess: (data, allergyId, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, allergyId, onMutateResult, mutationContext);
      },
      onError: (error, allergyId, onMutateResult, mutationContext) => {
        onErrorAllergy(queryClient, onMutateResult);
        options?.onError?.(error, allergyId, onMutateResult, mutationContext);
      },
      onSettled: (data, error, allergyId, onMutateResult, mutationContext) => {
        onSettledAllergy(queryClient);
        options?.onSettled?.(
          data,
          error,
          allergyId,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useAssignPatientAllergies: (
    options?: UseMutationOptions<
      PatientAllergiesResponse,
      Error,
      { patientId: string; body: AssignPatientAllergiesRequest },
      PatientAllergyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      PatientAllergiesResponse,
      Error,
      { patientId: string; body: AssignPatientAllergiesRequest },
      PatientAllergyOptimisticContext
    >({
      mutationKey: allergiesKeys.assign,
      mutationFn: ({ patientId, body }) =>
        functions.assignPatientAllergies(patientId, body),
      ...options,
      onMutate: ({ patientId, body }) =>
        onMutateAssignPatientAllergies(queryClient, patientId, body),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorPatientAllergy(queryClient, variables.patientId, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        onSettledAllergy(queryClient);
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  },

  useRemovePatientAllergy: (
    options?: UseMutationOptions<
      void,
      Error,
      { patientId: string; allergyId: string },
      PatientAllergyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { patientId: string; allergyId: string },
      PatientAllergyOptimisticContext
    >({
      mutationKey: allergiesKeys.remove,
      mutationFn: async ({ patientId, allergyId }) => {
        await functions.removePatientAllergy(patientId, allergyId);
      },
      ...options,
      onMutate: ({ patientId, allergyId }) =>
        onMutateRemovePatientAllergy(queryClient, patientId, allergyId),
      onSuccess: (data, variables, onMutateResult, mutationContext) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationContext);
      },
      onError: (error, variables, onMutateResult, mutationContext) => {
        onErrorPatientAllergy(queryClient, variables.patientId, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationContext);
      },
      onSettled: (data, error, variables, onMutateResult, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        options?.onSettled?.(
          data,
          error,
          variables,
          onMutateResult,
          mutationContext
        );
      }
    });
  }
};
