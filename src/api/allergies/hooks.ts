import { useEffect } from 'react';
import {
  useQuery,
  type UseMutationOptions,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useQuery as useConvexQuery } from 'convex/react';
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
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import { hooks as clinicSetupHooks } from '../clinic-setup/hooks';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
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

function syncAllergyListCache(
  queryClient: ReturnType<typeof useQueryClient>,
  params: GetAllergiesQueryParams | undefined,
  response: AllergyListResponse
) {
  queryClient.setQueryData(allergiesKeys.list(params), response);
}

function syncPatientAllergiesCache(
  queryClient: ReturnType<typeof useQueryClient>,
  patientId: string,
  response: PatientAllergiesResponse
) {
  queryClient.setQueryData(
    allergiesKeys.patientAllergyList(patientId),
    response
  );
}

export const hooks = {
  useGetAllergies: (
    params?: GetAllergiesQueryParams,
    options?: AllergiesQueryOptions<AllergyListResponse>
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const activeClinicEnabled =
      !convexAuthedQuerySkip && options?.enabled !== false;
    const activeClinicQuery = clinicSetupHooks.useGetActiveClinic({
      enabled: activeClinicEnabled
    });
    const clinicId = activeClinicQuery.data?.id;
    const { placeholderData, enabled, ...queryOptions } = options ?? {};
    const isEnabled = enabled === false ? false : !convexAuthedQuerySkip;
    const liveArgs =
      isEnabled && clinicId
        ? {
            clinicId,
            ...(params?.dangerLevel ? { dangerLevel: params.dangerLevel } : {}),
            ...(params?.filter ? { filter: params.filter } : {}),
            ...(params?.search ? { search: params.search } : {}),
            ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
            ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {})
          }
        : 'skip';
    const liveAllergies = useConvexQuery(
      convexApi.allergies.list,
      liveArgs
    );

    useEffect(() => {
      if (!liveAllergies) {
        return;
      }

      syncAllergyListCache(
        queryClient,
        params,
        liveAllergies as AllergyListResponse
      );
    }, [liveAllergies, params, queryClient]);

    return useQuery({
      queryKey: allergiesKeys.list(params),
      queryFn: () => functions.getAllergies(params),
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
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
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const activeClinicEnabled =
      !convexAuthedQuerySkip && options?.enabled !== false && !!patientId;
    const activeClinicQuery = clinicSetupHooks.useGetActiveClinic({
      enabled: activeClinicEnabled
    });
    const clinicId = activeClinicQuery.data?.id;
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled =
      !!patientId && (enabled === false ? false : !convexAuthedQuerySkip);
    const livePatientAllergies = useConvexQuery(
      convexApi.patientAllergies.listForPatient,
      isEnabled && clinicId ? { clinicId, patientId } : 'skip'
    );

    useEffect(() => {
      if (!livePatientAllergies || !patientId) {
        return;
      }

      syncPatientAllergiesCache(
        queryClient,
        patientId,
        livePatientAllergies as PatientAllergiesResponse
      );
    }, [livePatientAllergies, patientId, queryClient]);

    return useQuery({
      queryKey: allergiesKeys.patientAllergyList(patientId),
      queryFn: () => functions.getPatientAllergies(patientId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: isEnabled,
      ...queryOptions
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
