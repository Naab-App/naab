import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQueryClient } from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import type { MutationCallbacks } from '../common/types';
import {
  type BatchSyncDentistContext,
  type BatchSyncOptimisticContext,
  type UpdateVisitMutationVariables,
  type VisitOptimisticContext,
  invalidateVisitDomain,
  onErrorBatchSyncWithKpi,
  onErrorVisit,
  onMutateBatchSyncVisitsWithKpi,
  onMutateCreateVisit,
  onMutateDeleteVisit,
  onMutateUpdateVisit,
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
} from './types';

function useActiveClinicId() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinic?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinic === undefined,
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
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getVisits>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!enabled || activeClinic.shouldSkip || !activeClinic.activeClinicId) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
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
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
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
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getVisits>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getVisits>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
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
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getVisit>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!visitId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinic.shouldSkip ||
        !activeClinic.activeClinicId ||
        !visitId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        visitId
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      visitId
    ]);
    const query = useConvexQuery(convexApi.visits.getDetailed, queryArgs);

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getVisit>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getVisit>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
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
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getToothHistory>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!patientId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinic.shouldSkip ||
        !activeClinic.activeClinicId ||
        !patientId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        patientId
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      patientId
    ]);
    const query = useConvexQuery(
      convexApi.visits.getToothHistoryByPatient,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getToothHistory>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getToothHistory>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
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
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getPatientPunctuality>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!patientId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinic.shouldSkip ||
        !activeClinic.activeClinicId ||
        !patientId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        patientId
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      patientId
    ]);
    const query = useConvexQuery(
      convexApi.visits.getPatientPunctuality,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getPatientPunctuality>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getPatientPunctuality>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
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
    options?: MutationCallbacks<
      VisitResponse,
      CreateVisitRequest,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onMutate: async (variables) => {
        const context = await onMutateCreateVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, undefined, error);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempVisitId) {
          setVisitCreatedFromResponse(
            queryClient,
            context.tempVisitId,
            data,
            variables.patientId
          );
        }
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      UpdateVisitMutationVariables,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }: UpdateVisitMutationVariables) =>
        functions.updateVisit(visitId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdateVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error,
          undefined,
          false
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setVisitFromResponse(queryClient, variables.visitId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; patientId: string },
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }: { visitId: string; patientId: string }) =>
        functions.deleteVisit(visitId),
      onMutate: async (variables) => {
        const context = await onMutateDeleteVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error,
          undefined,
          true
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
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
      BatchSyncOptimisticContext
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
      onMutate: async (variables) => {
        const context = await onMutateBatchSyncVisitsWithKpi(
          queryClient,
          variables,
          variables.dentistContext ?? null
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        setVisitListDataFromBatchSync(
          queryClient,
          variables.patientId,
          data.data
        );
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);

        options?.onSettled?.(data, error, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorBatchSyncWithKpi(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context);
      }
    });
  }
};

export const visits = hooks;
