import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import { patientsKeys } from '../patients/keys';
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
  onSettledPatientAllergy,
  setAllergyFromResponse,
  setAssignedPatientAllergiesFromResponse,
  setCreatedAllergyIdFromResponse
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
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: allergiesKeys.list(params),
      queryFn: () => functions.getAllergies(params),
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        allergiesKeys.lists(),
        placeholderData
      ),
      ...queryOptions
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
      onSuccess: (data, variables, context, mutationContext) => {
        if (context?.tempId) {
          setCreatedAllergyIdFromResponse(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onError: (error, variables, context, mutationContext) => {
        onErrorAllergy(queryClient, context);
        options?.onError?.(error, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        options?.onSettled?.(data, error, variables, context, mutationContext);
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
      onSuccess: (data, variables, context, mutationContext) => {
        setAllergyFromResponse(queryClient, variables.allergyId, data);
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onError: (error, variables, context, mutationContext) => {
        onErrorAllergy(queryClient, context);
        options?.onError?.(error, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        options?.onSettled?.(data, error, variables, context, mutationContext);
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
      onError: (error, allergyId, context, mutationContext) => {
        onErrorAllergy(queryClient, context);
        options?.onError?.(error, allergyId, context, mutationContext);
      },
      onSettled: (data, error, allergyId, context, mutationContext) => {
        queryClient.invalidateQueries({ queryKey: allergiesKeys.lists() });
        queryClient.invalidateQueries({
          queryKey: allergiesKeys.patientAllergies(),
          exact: false
        });
        queryClient.invalidateQueries({
          queryKey: patientsKeys.lists(),
          exact: false
        });
        queryClient.invalidateQueries({
          queryKey: patientsKeys.details(),
          exact: false
        });
        options?.onSettled?.(data, error, allergyId, context, mutationContext);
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
      onSuccess: (data, variables, context, mutationContext) => {
        setAssignedPatientAllergiesFromResponse(
          queryClient,
          variables.patientId,
          data
        );
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onError: (error, variables, context, mutationContext) => {
        onErrorPatientAllergy(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context, mutationContext);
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
      onError: (error, variables, context, mutationContext) => {
        onErrorPatientAllergy(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  }
};
