import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@/lib/convex/live-state';

import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  PATIENTS_QUERY_GC_TIME,
  PATIENTS_QUERY_STALE_TIME
} from './cache-policy';
import {
  onSettledPatient,
  setPatientCreatedFromResponse,
  setPatientFromResponse
} from './cache-utils';

import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  PatientDentistsResponse,
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse,
  PatientsQueryOptions,
  RegenerateLinkResponse,
  RestorePatientResponse,
  ToothHistoryResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from '../common/api-types';

function toPatientListArgs(params?: GetPatientsQueryParams) {
  return {
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    filter: params?.filter,
    isActive: params?.isActive,
    status: params?.status,
    gender: params?.gender,
    familyId: params?.familyId,
    primaryDentistId: params?.visitedByDentistId,
    sortBy: params?.sortBy,
    sortOrder: params?.sortOrder
  };
}

export const hooks = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<PatientListResponse>
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { placeholderData, enabled, ...queryOptions } = options ?? {};
    const isEnabled = enabled ?? true;
    const livePatients = useConvexQuery(
      convexApi.patients.list,
      isEnabled && !convexAuthedQuerySkip ? toPatientListArgs(params) : 'skip'
    );

    useEffect(() => {
      if (livePatients === undefined) {
        return;
      }

      queryClient.setQueryData(keys.list(params), livePatients);
    }, [livePatients, params, queryClient]);

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      enabled: isEnabled,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions<PatientSummaryListResponse>
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = enabled ?? true;
    const liveSummary = useConvexQuery(
      convexApi.patients.getSummary,
      isEnabled && !convexAuthedQuerySkip
        ? {
            page: params?.page,
            limit: params?.limit,
            search: params?.search
          }
        : 'skip'
    );

    useEffect(() => {
      if (liveSummary === undefined) {
        return;
      }

      queryClient.setQueryData(keys.summary(params), liveSummary);
    }, [liveSummary, params, queryClient]);

    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useInfinitePatientsSummary: (
    search: string,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const limit = options?.limit ?? 10;

    return useInfiniteQuery({
      ...queryOptions.infiniteSummary({ search, limit }),
      enabled: options?.enabled ?? search.length >= 3
    });
  },

  useGetPatient: (
    patientId: string,
    options?: PatientsQueryOptions<PatientResponse>
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const livePatient = useConvexQuery(
      convexApi.patients.get,
      isEnabled && !convexAuthedQuerySkip ? { patientId } : 'skip'
    );

    useEffect(() => {
      if (livePatient === undefined || !patientId) {
        return;
      }

      queryClient.setQueryData(keys.detail(patientId), livePatient);
    }, [livePatient, patientId, queryClient]);

    return useQuery({
      queryKey: keys.detail(patientId),
      queryFn: () => functions.getPatient(patientId),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME,
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions<PatientDentistsResponse>
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const liveDentists = useConvexQuery(
      convexApi.patients.getDentists,
      isEnabled && !convexAuthedQuerySkip ? { patientId } : 'skip'
    );

    useEffect(() => {
      if (liveDentists === undefined || !patientId) {
        return;
      }

      queryClient.setQueryData(keys.patientDentists(patientId), liveDentists);
    }, [liveDentists, patientId, queryClient]);

    return useQuery({
      queryKey: keys.patientDentists(patientId),
      queryFn: () => functions.getPatientDentists(patientId),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createPatient,
      onSuccess: (data, variables) => {
        setPatientCreatedFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      { patientId: string; body: UpdatePatientRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      patientId: string;
      body: UpdatePatientRequest;
    }

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ patientId, body }: Variables) =>
        functions.updatePatient(patientId, body),
      onSuccess: (data, variables) => {
        setPatientFromResponse(queryClient, variables.patientId, data);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  },

  useDeletePatient: (options?: MutationCallbacks<void, string, void>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (patientId: string) => {
        await functions.deletePatient(patientId);
      },
      onSuccess: (data, patientId) => {
        queryClient.removeQueries({ queryKey: keys.detail(patientId) });
        options?.onSuccess?.(data, patientId, undefined);
      },
      onError: (error, patientId) => {
        options?.onError?.(error, patientId, undefined);
      },
      onSettled: (_data, _error, patientId) => {
        onSettledPatient(queryClient, patientId);
        options?.onSettled?.(_data, _error, patientId, undefined);
      }
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.restore,
      mutationFn: (patientId: string) => functions.restorePatient(patientId),
      onSuccess: (data, patientId) => {
        setPatientFromResponse(queryClient, patientId, data);
        options?.onSuccess?.(data, patientId, undefined);
      },
      onError: (error, patientId) => {
        options?.onError?.(error, patientId, undefined);
      },
      onSettled: (_data, _error, patientId) => {
        onSettledPatient(queryClient, patientId);
        options?.onSettled?.(_data, _error, patientId, undefined);
      }
    });
  },

  useGetToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams,
    options?: PatientsQueryOptions<ToothHistoryResponse>
  ) => {
    return useQuery({
      queryKey: keys.patientToothHistory(patientId, params),
      queryFn: () => functions.getToothHistory(patientId, params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: !!patientId,
      ...options
    });
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<RegenerateLinkResponse, Error, string, undefined>({
      mutationFn: (patientId: string) => functions.regenerateLink(patientId),
      onSuccess: (data, patientId, context) => {
        queryClient.setQueryData<PatientResponse>(
          keys.detail(patientId),
          (old) => {
            if (!old) return old;

            return {
              ...old,
              linkCode: data.linkCode,
              linkToken: data.linkToken
            };
          }
        );
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        options?.onError?.(error, patientId, context);
      }
    });
  }
};

export const patients = hooks;
