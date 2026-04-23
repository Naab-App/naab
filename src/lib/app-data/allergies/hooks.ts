import { useEffect } from 'react';
import {
  useQuery,
  type MutationListenerOptions,
  useMutation,
  useQueryClient
} from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import {
  onSettledPatientAllergy,
  setAllergyCreatedFromResponse,
  setAllergyFromResponse,
  setAssignedPatientAllergiesFromResponse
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
    options?: MutationListenerOptions<
      AllergyResponse,
      Error,
      CreateAllergyRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<AllergyResponse, Error, CreateAllergyRequest, void>({
      mutationKey: allergiesKeys.create,
      mutationFn: functions.createAllergy,
      ...options,
      onSuccess: (data, variables, context) => {
        setAllergyCreatedFromResponse(queryClient, data);
        void options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        void options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        void options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateAllergy: (
    options?: MutationListenerOptions<
      AllergyResponse,
      Error,
      { allergyId: string; body: UpdateAllergyRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      AllergyResponse,
      Error,
      { allergyId: string; body: UpdateAllergyRequest },
      void
    >({
      mutationKey: allergiesKeys.update,
      mutationFn: ({ allergyId, body }) =>
        functions.updateAllergy(allergyId, body),
      ...options,
      onSuccess: (data, variables, context) => {
        setAllergyFromResponse(queryClient, variables.allergyId, data);
        void options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        void options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        void options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteAllergy: (
    options?: MutationListenerOptions<unknown, Error, string, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<unknown, Error, string, void>({
      mutationKey: allergiesKeys.delete,
      mutationFn: async (allergyId: string) => {
        await functions.deleteAllergy(allergyId);
      },
      ...options,
      onError: (error, allergyId, context) => {
        void options?.onError?.(error, allergyId, context);
      },
      onSettled: (data, error, allergyId, context) => {
        void queryClient.invalidateQueries({ queryKey: allergiesKeys.lists() });
        void queryClient.invalidateQueries({
          queryKey: allergiesKeys.patientAllergies(),
          exact: false
        });
        void options?.onSettled?.(data, error, allergyId, context);
      }
    });
  },

  useAssignPatientAllergies: (
    options?: MutationListenerOptions<
      PatientAllergiesResponse,
      Error,
      { patientId: string; body: AssignPatientAllergiesRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      PatientAllergiesResponse,
      Error,
      { patientId: string; body: AssignPatientAllergiesRequest },
      void
    >({
      mutationKey: allergiesKeys.assign,
      mutationFn: ({ patientId, body }) =>
        functions.assignPatientAllergies(patientId, body),
      ...options,
      onSuccess: (data, variables, context) => {
        setAssignedPatientAllergiesFromResponse(
          queryClient,
          variables.patientId,
          data
        );
        void options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        void options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        void options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useRemovePatientAllergy: (
    options?: MutationListenerOptions<
      void,
      Error,
      { patientId: string; allergyId: string },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { patientId: string; allergyId: string },
      void
    >({
      mutationKey: allergiesKeys.remove,
      mutationFn: async ({ patientId, allergyId }) => {
        await functions.removePatientAllergy(patientId, allergyId);
      },
      ...options,
      onError: (error, variables, context) => {
        void options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatientAllergy(queryClient, variables.patientId);
        void options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};
