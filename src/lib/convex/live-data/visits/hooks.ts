import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQueryClient } from '@/lib/convex/live-state';
import { useQuery as useConvexQuery } from 'convex/react';
import type { MutationCallbacks } from '../common/types';
import {
  type BatchSyncDentistContext,
  type UpdateVisitMutationVariables,
  invalidateVisitDomain,
  onSettledSyncVisitInvoices,
  onSettledVisit,
  seedInvoiceCachesFromSyncedVisits,
  setVisitCreatedFromResponse,
  setVisitFromResponse,
  setVisitListDataFromBatchSync
} from './cache-utils';

import { keys } from './keys';
import { functions } from './requests';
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
} from '../common/api-types';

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
  useGetVisits: (
    filters: VisitListFilters,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getVisits>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getVisits>> | undefined
    >(undefined);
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
    const query = useConvexQuery(convexApi.visits.listDetailed, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getVisits>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getVisits>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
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
        data: await functions.getVisits(filters)
      })
    };
  },

  useGetVisit: (
    visitId: string,
    options?: VisitsQueryOptions<Awaited<ReturnType<typeof functions.getVisit>>>
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getVisit>> | undefined
    >(undefined);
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
    const query = useConvexQuery(convexApi.visits.getDetailed, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getVisit>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getVisit>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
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
        data: await functions.getVisit(visitId)
      })
    };
  },

  useGetToothHistory: (
    patientId: string,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getToothHistory>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getToothHistory>> | undefined
    >(undefined);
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
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getToothHistory>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getToothHistory>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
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
        data: await functions.getToothHistory(patientId)
      })
    };
  },

  useGetPatientPunctuality: (
    patientId: string,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getPatientPunctuality>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getPatientPunctuality>> | undefined
    >(undefined);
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
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getPatientPunctuality>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getPatientPunctuality>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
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
        data: await functions.getPatientPunctuality(patientId)
      })
    };
  },

  useCreateVisit: (
    options?: MutationCallbacks<VisitResponse, CreateVisitRequest, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledVisit(queryClient, variables.patientId, undefined, error);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setVisitCreatedFromResponse(queryClient, data, variables.patientId);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      UpdateVisitMutationVariables,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }: UpdateVisitMutationVariables) =>
        functions.updateVisit(visitId, body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error,
          undefined,
          false
        );
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setVisitFromResponse(queryClient, variables.visitId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; patientId: string },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }: { visitId: string; patientId: string }) =>
        functions.deleteVisit(visitId),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error,
          undefined,
          true
        );
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      ToothTreatmentResponse,
      { visitId: string; body: AddToothTreatmentRequest; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.addToothTreatment,
      mutationFn: ({
        visitId,
        body
      }: {
        visitId: string;
        body: AddToothTreatmentRequest;
        patientId: string;
      }) => functions.addToothTreatment(visitId, body),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(
          data as ToothTreatmentResponse | undefined,
          error,
          variables,
          context
        );
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(
          data as unknown as ToothTreatmentResponse,
          variables,
          context
        );
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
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
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.updateToothTreatment,
      mutationFn: ({
        visitId,
        toothTreatmentId,
        body
      }: {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }) => functions.updateToothTreatment(visitId, toothTreatmentId, body),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; toothTreatmentId: string; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.removeToothTreatment,
      mutationFn: ({
        visitId,
        toothTreatmentId
      }: {
        visitId: string;
        toothTreatmentId: string;
        patientId: string;
      }) => functions.removeToothTreatment(visitId, toothTreatmentId),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      Awaited<ReturnType<typeof functions.syncVisitInvoices>>,
      SyncVisitInvoicesRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.syncInvoices,
      mutationFn: functions.syncVisitInvoices,
      onSuccess: (data, variables, context) => {
        seedInvoiceCachesFromSyncedVisits(queryClient, data.data);
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useBatchSyncVisits: (
    options?: MutationCallbacks<
      BatchSyncResponse,
      BatchSyncRequest & { dentistContext?: BatchSyncDentistContext | null },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.batchSync,
      mutationFn: ({
        dentistContext: _dentistContext,
        preAppliedPatientPriceDelta: _preAppliedPatientPriceDelta,
        ...request
      }: BatchSyncRequest & {
        dentistContext?: BatchSyncDentistContext | null;
      }) => functions.batchSync(request),
      onSuccess: (data, variables) => {
        setVisitListDataFromBatchSync(
          queryClient,
          variables.patientId,
          data.data
        );
        options?.onSuccess?.(data, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);

        options?.onSettled?.(data, error, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      }
    });
  }
};

export const visits = hooks;
