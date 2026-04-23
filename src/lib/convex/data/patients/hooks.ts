import { useCallback, useEffect, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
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
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { useMutation as useConvexMutation } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  filterToothHistory,
  queries as patientQueries
} from '@/lib/convex/data/patients/queries';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import type { FunctionArgs } from 'convex/server';

const PATIENTS_SUMMARY_PAGE_DEFAULT = 20;

function getPlaceholderData(staleWhileRevalidate?: boolean) {
  return staleWhileRevalidate === true ? keepPreviousData : undefined;
}

export const hooks = {
  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = enabled ?? true;
    const query = useQuery({
      ...patientQueries.list(
        !isEnabled || convexAuthedQuerySkip ? 'skip' : params
      ),
      placeholderData: getPlaceholderData(staleWhileRevalidate)
    });

    return {
      data: query.data as PatientListResponse | undefined,
      isLoading: isEnabled && (convexAuthedQuerySkip || query.isPending),
      isFetching: query.isFetching
    };
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = enabled ?? true;
    const query = useQuery({
      ...patientQueries.summary(
        !isEnabled || convexAuthedQuerySkip ? 'skip' : params
      ),
      placeholderData: getPlaceholderData(staleWhileRevalidate)
    });

    return {
      data: query.data as PatientSummaryListResponse | undefined,
      isLoading: isEnabled && (convexAuthedQuerySkip || query.isPending),
      isFetching: query.isFetching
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
    const [pageCount, setPageCount] = useState(1);

    useEffect(() => {
      setPageCount(1);
    }, [baseEnabled, limit, search]);

    const pageNumbers = useMemo(() => {
      if (!baseEnabled) {
        return [];
      }

      return Array.from({ length: pageCount }, (_, index) => index + 1);
    }, [baseEnabled, pageCount]);

    const pageQueries = useQueries({
      queries: pageNumbers.map((page) =>
        patientQueries.summary({
          page,
          limit,
          search: search || undefined
        })
      )
    });

    const pages = useMemo(
      () =>
        pageQueries
          .map((query) => query.data as PatientSummaryListResponse | undefined)
          .filter((page) => page !== undefined),
      [pageQueries]
    );

    const lastPage = pages[pages.length - 1];
    const hasNextPage = lastPage?.meta.hasNextPage ?? false;
    const isLoadingNextPage =
      baseEnabled && pageCount > 1 && pageCount > pages.length;
    const isLoadingInitial =
      baseEnabled &&
      pageCount === 1 &&
      pages.length === 0 &&
      pageQueries[0]?.isPending === true;

    const fetchNextPage = useCallback(() => {
      if (!baseEnabled || isLoadingNextPage || !lastPage?.meta.hasNextPage) {
        return;
      }

      setPageCount((current) => current + 1);
    }, [baseEnabled, isLoadingNextPage, lastPage?.meta.hasNextPage]);

    return {
      data:
        pages.length > 0
          ? {
              pages,
              pageParams: pages.map((_, index) => index + 1)
            }
          : undefined,
      isLoading: isLoadingInitial || isLoadingNextPage,
      fetchNextPage,
      hasNextPage,
      isLoadingNextPage
    };
  },

  useGetPatient: (patientId: string, options?: PatientsQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const query = useQuery({
      ...patientQueries.detail(
        !isEnabled || convexAuthedQuerySkip || !patientId ? 'skip' : patientId
      ),
      placeholderData: getPlaceholderData(staleWhileRevalidate)
    });

    return {
      data: query.data as PatientResponse | undefined,
      isLoading: isEnabled && (convexAuthedQuerySkip || query.isPending),
      isFetching: query.isFetching
    };
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const query = useQuery({
      ...patientQueries.dentists(
        !isEnabled || convexAuthedQuerySkip || !patientId ? 'skip' : patientId
      ),
      placeholderData: getPlaceholderData(staleWhileRevalidate)
    });

    return {
      data: query.data as PatientDentistsResponse | undefined,
      isLoading: isEnabled && (convexAuthedQuerySkip || query.isPending),
      isFetching: query.isFetching
    };
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      void
    >
  ) => {
    const createPatient = useConvexMutation(convexApi.patients.create);

    return useConvexMutationRequest({
      mutation: (body: CreatePatientRequest) =>
        createPatient(
          castConvexArgs<FunctionArgs<typeof convexApi.patients.create>>(body)
        ),
      ...options
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      { patientId: string; body: UpdatePatientRequest },
      void
    >
  ) => {
    const updatePatient = useConvexMutation(convexApi.patients.update);

    interface Variables {
      patientId: string;
      body: UpdatePatientRequest;
    }

    return useConvexMutationRequest({
      mutation: ({ patientId, body }: Variables) =>
        updatePatient(
          castConvexArgs<FunctionArgs<typeof convexApi.patients.update>>({
            patientId,
            ...body
          })
        ),
      ...options
    });
  },

  useDeletePatient: (options?: MutationCallbacks<void, string, void>) => {
    const deletePatient = useConvexMutation(convexApi.patients.remove);

    return useConvexMutationRequest({
      mutation: async (patientId: string) => {
        await deletePatient({ patientId });
      },
      ...options
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, void>
  ) => {
    const restorePatient = useConvexMutation(convexApi.patients.restore);

    return useConvexMutationRequest({
      mutation: (patientId: string) => restorePatient({ patientId }),
      ...options
    });
  },

  useGetToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = Boolean(patientId) && (enabled ?? true);
    const query = useQuery({
      ...patientQueries.toothHistory(
        !isEnabled || convexAuthedQuerySkip || !patientId ? 'skip' : patientId
      ),
      placeholderData: getPlaceholderData(staleWhileRevalidate)
    });

    const data = useMemo(
      (): ToothHistoryResponse | undefined =>
        filterToothHistory(
          query.data as ToothHistoryResponse | undefined,
          params?.toothNumber
        ),
      [params?.toothNumber, query.data]
    );

    return {
      data,
      isLoading: isEnabled && (convexAuthedQuerySkip || query.isPending),
      isFetching: query.isFetching
    };
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    const regenerateLink = useConvexMutation(convexApi.patients.regenerateLink);

    return useConvexMutationRequest<
      RegenerateLinkResponse,
      Error,
      string,
      undefined
    >({
      mutation: (patientId: string) => regenerateLink({ patientId }),
      ...options
    });
  }
};

export const patients = hooks;
