import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/patients';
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
} from '@/lib/convex/api';

function useActiveClinicId() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinicId = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinicId?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinicId === undefined,
    shouldSkip: convexAuthedQuerySkip
  };
}

function toPatientListArgs(params?: GetPatientsQueryParams) {
  return {
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    filter: params?.filter,
    isActive: params?.isActive,
    gender: params?.gender,
    familyId: params?.familyId,
    primaryDentistId: params?.primaryDentistId,
    sortBy: params?.sortBy,
    sortOrder: params?.sortOrder
  };
}

const PATIENTS_SUMMARY_PAGE_DEFAULT = 20;

export const hooks = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions<PatientListResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<PatientListResponse | undefined>(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
    const isEnabled = enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!isEnabled || convexAuthedQuerySkip) {
        return 'skip' as const;
      }

      return toPatientListArgs(params);
    }, [convexAuthedQuerySkip, isEnabled, params]);
    const query = useConvexQuery(convexApi.patients.list, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as PatientListResponse;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as PatientListResponse)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPatients(params)
      }),
      ...restOptions
    };
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions<PatientSummaryListResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<PatientSummaryListResponse | undefined>(
      undefined
    );
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled = enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!isEnabled || convexAuthedQuerySkip) {
        return 'skip' as const;
      }

      return {
        page: params?.page,
        limit: params?.limit,
        search: params?.search
      };
    }, [convexAuthedQuerySkip, isEnabled, params?.limit, params?.page, params?.search]);
    const query = useConvexQuery(convexApi.patients.getSummary, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as PatientSummaryListResponse;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as PatientSummaryListResponse)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPatientsSummary(params)
      }),
      ...restOptions
    };
  },

  useInfinitePatientsSummary: (
    search: string,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const limit = options?.limit ?? PATIENTS_SUMMARY_PAGE_DEFAULT;
    const baseEnabled =
      (options?.enabled ?? search.length >= 3) && !convexAuthedQuerySkip;
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState<PatientSummaryListResponse[]>([]);
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
    const filterKey = `${search}|${limit}|${baseEnabled}`;
    const filterKeyRef = useRef(filterKey);

    useEffect(() => {
      if (filterKeyRef.current === filterKey) {
        return;
      }
      filterKeyRef.current = filterKey;
      setPage(1);
      setPages([]);
    }, [filterKey]);

    const queryArgs = useMemo(() => {
      if (!baseEnabled) {
        return 'skip' as const;
      }

      return {
        page,
        limit,
        search: search || undefined
      };
    }, [baseEnabled, limit, page, search]);

    const live = useConvexQuery(convexApi.patients.getSummary, queryArgs);

    useEffect(() => {
      if (live === undefined) {
        return;
      }
      setPages((prev) => {
        const next = [...prev];
        next[page - 1] = live as PatientSummaryListResponse;

        return next;
      });
      if (isFetchingNextPage) {
        setIsFetchingNextPage(false);
      }
    }, [live, page, isFetchingNextPage]);

    const data =
      pages.length > 0
        ? {
            pages,
            pageParams: pages.map((_, i) => i + 1)
          }
        : live !== undefined
          ? {
              pages: [live as PatientSummaryListResponse],
              pageParams: [page]
            }
          : undefined;

    const hasNext =
      (data?.pages[data.pages.length - 1] ?? (live as PatientSummaryListResponse | undefined))
        ?.meta.hasNextPage ?? false;

    const fetchNextPage = useCallback(() => {
      const last =
        data?.pages[data.pages.length - 1] ?? (live as PatientSummaryListResponse | undefined);
      if (!last?.meta.hasNextPage) {
        return;
      }
      setIsFetchingNextPage(true);
      setPage((p) => p + 1);
    }, [data?.pages, live]);

    const isLoading =
      baseEnabled &&
      page === 1 &&
      pages.length === 0 &&
      live === undefined;
    const isFetching = isLoading || isFetchingNextPage;

    return {
      data,
      error: null,
      isError: false,
      isLoading,
      isFetching,
      isPending: isLoading,
      fetchNextPage,
      hasNextPage: hasNext,
      isFetchingNextPage,
      refetch: async () => ({
        data: await functions.getPatientsSummary({
          page: 1,
          limit,
          search: search || undefined
        })
      })
    };
  },

  useGetPatient: (
    patientId: string,
    options?: PatientsQueryOptions<PatientResponse>
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<PatientResponse | undefined>(undefined);
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const queryArgs = useMemo(() => {
      if (!isEnabled || activeClinicId.shouldSkip || !patientId) {
        return 'skip' as const;
      }

      return { patientId };
    }, [activeClinicId.shouldSkip, isEnabled, patientId]);
    const query = useConvexQuery(convexApi.patients.get, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as PatientResponse;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as PatientResponse)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPatient(patientId)
      }),
      ...restOptions
    };
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions<PatientDentistsResponse>
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<PatientDentistsResponse | undefined>(
      undefined
    );
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const queryArgs = useMemo(() => {
      if (!isEnabled || activeClinicId.shouldSkip || !patientId) {
        return 'skip' as const;
      }

      return { patientId };
    }, [activeClinicId.shouldSkip, isEnabled, patientId]);
    const query = useConvexQuery(convexApi.patients.getDentists, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as PatientDentistsResponse;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as PatientDentistsResponse)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPatientDentists(patientId)
      }),
      ...restOptions
    };
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['patients', 'create'] as const,
      mutationFn: functions.createPatient,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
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
    interface Variables {
      patientId: string;
      body: UpdatePatientRequest;
    }

    return useMutation({
      mutationKey: ['patients', 'update'] as const,
      mutationFn: ({ patientId, body }: Variables) =>
        functions.updatePatient(patientId, body),
      onSuccess: (data, variables) => {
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
    return useMutation({
      mutationKey: ['patients', 'delete'] as const,
      mutationFn: async (patientId: string) => {
        await functions.deletePatient(patientId);
      },
      onSuccess: (data, patientId) => {
        options?.onSuccess?.(data, patientId, undefined);
      },
      onError: (error, patientId) => {
        options?.onError?.(error, patientId, undefined);
      },
      onSettled: (_data, _error, patientId) => {
        options?.onSettled?.(_data, _error, patientId, undefined);
      }
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, void>
  ) => {
    return useMutation({
      mutationKey: ['patients', 'restore'] as const,
      mutationFn: (patientId: string) => functions.restorePatient(patientId),
      onSuccess: (data, patientId) => {
        options?.onSuccess?.(data, patientId, undefined);
      },
      onError: (error, patientId) => {
        options?.onError?.(error, patientId, undefined);
      },
      onSettled: (_data, _error, patientId) => {
        options?.onSettled?.(_data, _error, patientId, undefined);
      }
    });
  },

  useGetToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams,
    options?: PatientsQueryOptions<ToothHistoryResponse>
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<ToothHistoryResponse | undefined>(undefined);
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const queryArgs = useMemo(() => {
      if (!isEnabled || activeClinicId.shouldSkip || !patientId) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId ?? undefined,
        patientId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      isEnabled,
      patientId
    ]);
    const raw = useConvexQuery(
      convexApi.visits.getToothHistoryByPatient,
      queryArgs
    ) as ToothHistoryResponse | undefined;

    const data = useMemo((): ToothHistoryResponse | undefined => {
      if (raw === undefined) {
        return undefined;
      }
      if (params?.toothNumber === undefined) {
        return raw;
      }

      return {
        data: raw.data.filter(
          (entry) => entry.toothNumber === params.toothNumber
        )
      };
    }, [params?.toothNumber, raw]);

    if (data !== undefined) {
      previousDataRef.current = data;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const displayData =
      data !== undefined
        ? data
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && raw === undefined && displayData === undefined));

    return {
      data: displayData,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getToothHistory(patientId, params)
      }),
      ...restOptions
    };
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    return useMutation<RegenerateLinkResponse, Error, string, undefined>({
      mutationFn: (patientId: string) => functions.regenerateLink(patientId),
      onSuccess: (data, patientId, context) => {
        options?.onSuccess?.(data, patientId, context);
      },
      onError: (error, patientId, context) => {
        options?.onError?.(error, patientId, context);
      }
    });
  }
};

export const patients = hooks;
