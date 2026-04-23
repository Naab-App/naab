import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  SyncVisitInvoicesRequest,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  VisitListFilters,
  VisitResponse,
  VisitsQueryOptions
} from '@/lib/convex/api';
import { useAsyncRequest } from '@/lib/convex/async-request';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import {
  type MutationCallbacks,
  withMutationCallbacks
} from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/visits';
import type {
  BatchSyncDentistContext,
  UpdateVisitMutationVariables
} from '@/lib/convex/data/visit-types';
import { useRetainedQueryResult } from '@/lib/convex/retained-query-result';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';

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

export const hooks = {
  useGetVisits: (filters: VisitListFilters, options?: VisitsQueryOptions) => {
    const activeClinicId = useActiveClinicId();
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        patientId: filters.patientId,
        dentistId: filters.dentistId,
        status:
          filters.status === 'draft' ||
          filters.status === 'scheduled' ||
          filters.status === 'completed' ||
          filters.status === 'cancelled' ||
          filters.status === 'no_show'
            ? filters.status
            : filters.status
              ? 'scheduled'
              : undefined,
        date: filters.date,
        start: filters.start,
        end: filters.end,
        excludeFinished: filters.excludeFinished,
        upcomingOnly: filters.upcomingOnly,
        unpaidOnly: filters.unpaidOnly,
        invoiceStatus:
          filters.invoiceStatus === 'draft' ||
          filters.invoiceStatus === 'pending' ||
          filters.invoiceStatus === 'partial' ||
          filters.invoiceStatus === 'paid' ||
          filters.invoiceStatus === 'cancelled'
            ? filters.invoiceStatus
            : undefined,
        page: filters.page,
        limit: filters.limit,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      filters.date,
      filters.dentistId,
      filters.end,
      filters.excludeFinished,
      filters.invoiceStatus,
      filters.limit,
      filters.page,
      filters.patientId,
      filters.sortBy,
      filters.sortOrder,
      filters.start,
      filters.status,
      filters.unpaidOnly,
      filters.upcomingOnly
    ]);
    const query = useConvexQuery(convexApi.visits.listDetailed, queryArgs) as
      | Awaited<ReturnType<typeof functions.getVisits>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled,
      keepPrevious:
        options?.staleWhileRevalidate === true &&
        activeClinicId.isLoading &&
        queryArgs !== 'skip',
      isBaseLoading: activeClinicId.isLoading
    });

    return {
      data,
      isLoading
    };
  },

  useGetVisit: (visitId: string, options?: VisitsQueryOptions) => {
    const activeClinicId = useActiveClinicId();
    const enabled = (options?.enabled ?? true) && !!visitId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId ||
        !visitId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        visitId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      visitId
    ]);
    const query = useConvexQuery(convexApi.visits.getDetailed, queryArgs) as
      | Awaited<ReturnType<typeof functions.getVisit>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled,
      keepPrevious:
        options?.staleWhileRevalidate === true &&
        activeClinicId.isLoading &&
        queryArgs !== 'skip',
      isBaseLoading: activeClinicId.isLoading
    });

    return {
      data,
      isLoading
    };
  },

  useGetToothHistory: (patientId: string, options?: VisitsQueryOptions) => {
    const activeClinicId = useActiveClinicId();
    const enabled = (options?.enabled ?? true) && !!patientId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId ||
        !patientId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        patientId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      patientId
    ]);
    const query = useConvexQuery(
      convexApi.visits.getToothHistoryByPatient,
      queryArgs
    ) as Awaited<ReturnType<typeof functions.getToothHistory>> | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled,
      keepPrevious:
        options?.staleWhileRevalidate === true &&
        activeClinicId.isLoading &&
        queryArgs !== 'skip',
      isBaseLoading: activeClinicId.isLoading
    });

    return {
      data,
      isLoading
    };
  },

  useGetPatientPunctuality: (
    patientId: string,
    options?: VisitsQueryOptions
  ) => {
    const activeClinicId = useActiveClinicId();
    const enabled = (options?.enabled ?? true) && !!patientId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId ||
        !patientId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        patientId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      patientId
    ]);
    const query = useConvexQuery(
      convexApi.visits.getPatientPunctuality,
      queryArgs
    ) as
      | Awaited<ReturnType<typeof functions.getPatientPunctuality>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled,
      keepPrevious:
        options?.staleWhileRevalidate === true &&
        activeClinicId.isLoading &&
        queryArgs !== 'skip',
      isBaseLoading: activeClinicId.isLoading
    });

    return {
      data,
      isLoading
    };
  },

  useCreateVisit: (
    options?: MutationCallbacks<VisitResponse, CreateVisitRequest, void>
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(functions.createVisit, options)
    );
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      UpdateVisitMutationVariables,
      void
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({ visitId, body }: UpdateVisitMutationVariables) =>
          functions.updateVisit(visitId, body),
        options
      )
    );
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; patientId: string },
      void
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({ visitId }: { visitId: string; patientId: string }) =>
          functions.deleteVisit(visitId),
        options
      )
    );
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      ToothTreatmentResponse,
      { visitId: string; body: AddToothTreatmentRequest; patientId: string }
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({
          visitId,
          body
        }: {
          visitId: string;
          body: AddToothTreatmentRequest;
          patientId: string;
        }) => functions.addToothTreatment(visitId, body),
        options
      )
    );
  },

  useUpdateToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({
          visitId,
          toothTreatmentId,
          body
        }: {
          visitId: string;
          toothTreatmentId: string;
          body: UpdateToothTreatmentRequest;
          patientId: string;
        }) => functions.updateToothTreatment(visitId, toothTreatmentId, body),
        options
      )
    );
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; toothTreatmentId: string; patientId: string }
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({
          visitId,
          toothTreatmentId
        }: {
          visitId: string;
          toothTreatmentId: string;
          patientId: string;
        }) => functions.removeToothTreatment(visitId, toothTreatmentId),
        options
      )
    );
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      Awaited<ReturnType<typeof functions.syncVisitInvoices>>,
      SyncVisitInvoicesRequest
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(functions.syncVisitInvoices, options)
    );
  },

  useBatchSyncVisits: (
    options?: MutationCallbacks<
      BatchSyncResponse,
      BatchSyncRequest & { dentistContext?: BatchSyncDentistContext | null },
      void
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        ({
          dentistContext: _dentistContext,
          preAppliedPatientPriceDelta: _preAppliedPatientPriceDelta,
          ...request
        }: BatchSyncRequest & {
          dentistContext?: BatchSyncDentistContext | null;
        }) => functions.batchSync(request),
        options
      )
    );
  }
};

export const visits = hooks;
