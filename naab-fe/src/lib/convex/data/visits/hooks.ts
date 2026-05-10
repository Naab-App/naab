import { api as convexApi } from '@/lib/convex/api';
import {
  invalidateInvoiceConvexQueries,
  invalidateVisitConvexQueries
} from '@/lib/convex/cache-updates';
import { syncVisitInvoices } from '@/lib/convex/client-functions';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  getDashboardTodayVisitCacheSnapshots,
  getVisitFromCache,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache,
  replaceOptimisticVisitInCache,
  restoreDashboardTodayVisitCacheSnapshots,
  syncVisitResponseToCache,
  syncVisitResponsesToCache
} from '@/lib/convex/data/visits/cache-updates';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { OPTIMISTIC_VISIT_ID_PREFIX } from '@/lib/convex/data/visits/types';
import type {
  AddToothTreatmentRequest,
  AddToothTreatmentResponse,
  BatchSyncDentistContext,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  CreateVisitResponse,
  DeleteVisitResponse,
  GetVisitsQueryParams,
  PatientPunctualityResponse,
  RemoveToothTreatmentResponse,
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  ToothHistoryResponse,
  UpdateToothTreatmentRequest,
  UpdateToothTreatmentResponse,
  UpdateVisitMutationVariables,
  UpdateVisitRequest,
  UpdateVisitResponse,
  VisitListResponse,
  VisitResponse,
  VisitsQueryOptions
} from '@/lib/convex/data/visits/types';
import {
  useAsyncRequest,
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

function parseOptionalTimestamp(value: string | null | undefined) {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }

  return Date.parse(value);
}

function toConvexVisitStatus(status: UpdateVisitRequest['status']) {
  switch (status) {
    case 'draft':
    case 'scheduled':
    case 'completed':
    case 'cancelled':
    case 'no_show':
      return status;
    default:
      return undefined;
  }
}

function toCreateVisitArgs(body: CreateVisitRequest) {
  const {
    treatmentPriceOverrides: _treatmentPriceOverrides,
    scheduledAt,
    endTime,
    treatmentPlanId,
    ...rest
  } = body;

  return {
    ...rest,
    treatmentPlanId: treatmentPlanId ?? undefined,
    scheduledAt: parseOptionalTimestamp(scheduledAt),
    endTime: parseOptionalTimestamp(endTime)
  };
}

let optimisticVisitSequence = 0;

function createOptimisticVisitId() {
  optimisticVisitSequence += 1;

  return `${OPTIMISTIC_VISIT_ID_PREFIX}${Date.now()}:${optimisticVisitSequence}`;
}

function buildOptimisticVisit(body: CreateVisitRequest): VisitResponse {
  const nowIso = new Date().toISOString();
  const scheduledAt = body.scheduledAt ?? null;

  return {
    id: createOptimisticVisitId(),
    patientId: body.patientId,
    dentistId: body.dentistId,
    branchId: body.branchId,
    treatmentPlanId: body.treatmentPlanId ?? null,
    organizationId: '',
    title: body.title ?? null,
    notes: body.notes ?? null,
    treatmentPriceOverrides: body.treatmentPriceOverrides ?? {},
    dentition: body.dentition ?? 'adult',
    status: scheduledAt ? 'scheduled' : 'draft',
    scheduledAt,
    endTime: body.endTime ?? null,
    checkedInAt: null,
    completedAt: null,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: '',
    isDentistArchived: false,
    toothTreatments: [],
    stockItems: [],
    invoiceId: null,
    invoiceStatus: null,
    invoicePaidAmount: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    isOptimistic: true
  };
}

function toUpdateVisitArgs(visitId: string, body: UpdateVisitRequest) {
  const {
    treatmentPriceOverrides: _treatmentPriceOverrides,
    scheduledAt,
    endTime,
    patientArrivedAt,
    status,
    ...rest
  } = body;

  return {
    visitId,
    ...rest,
    status: toConvexVisitStatus(status),
    scheduledAt: parseOptionalTimestamp(scheduledAt),
    endTime: parseOptionalTimestamp(endTime),
    patientArrivedAt: parseOptionalTimestamp(patientArrivedAt)
  };
}

function refreshVisitQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
}

function refreshVisitAndInvoiceQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
  void invalidateInvoiceConvexQueries(queryClient);
}

export const hooks = {
  useGetVisits: (
    params?: GetVisitsQueryParams,
    options?: VisitsQueryOptions
  ) => {
    const query = useQuery({
      ...visitQueries.list(params, options?.enabled)
    }) as ReturnType<typeof useQuery> & {
      data: VisitListResponse | undefined;
    };

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetVisit: (visitId: string, options?: VisitsQueryOptions) => {
    const isEnabled = !!visitId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.detail(visitId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: VisitResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetToothHistory: (patientId: string, options?: VisitsQueryOptions) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.toothHistory(patientId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: ToothHistoryResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetPatientPunctuality: (
    patientId: string,
    options?: VisitsQueryOptions
  ) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.punctuality(patientId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: PatientPunctualityResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreateVisit: (
    options?: MutationCallbacks<CreateVisitResponse, CreateVisitRequest, void>
  ) => {
    const queryClient = useQueryClient();
    const createVisit = useConvexMutation(convexApi.visits.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateVisitRequest) => {
        const optimisticVisit = buildOptimisticVisit(body);
        syncVisitResponseToCache(queryClient, optimisticVisit);

        try {
          const data = await createVisit(toCreateVisitArgs(body));
          replaceOptimisticVisitInCache(
            queryClient,
            optimisticVisit.id,
            data.visit
          );

          return data;
        } catch (error) {
          removeVisitFromCache(queryClient, optimisticVisit.id);
          refreshVisitQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponseToCache(queryClient, data.visit);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      UpdateVisitResponse,
      UpdateVisitMutationVariables,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateVisit = useConvexMutation(convexApi.visits.update);

    return useConvexMutationRequest({
      mutation: ({ visitId, body }: UpdateVisitMutationVariables) =>
        updateVisit(toUpdateVisitArgs(visitId, body)),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponseToCache(queryClient, data.visit);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      DeleteVisitResponse,
      { visitId: string; patientId: string },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const deleteVisit = useConvexMutation(convexApi.visits.remove);

    return useConvexMutationRequest({
      mutation: async ({ visitId }: { visitId: string; patientId: string }) => {
        const cachedVisit = getVisitFromCache(queryClient, visitId);
        const cachedDashboardTodayVisits = getDashboardTodayVisitCacheSnapshots(
          queryClient,
          visitId
        );
        removeVisitFromCache(queryClient, visitId);
        removeDashboardTodayVisitFromCache(queryClient, visitId);

        try {
          return await deleteVisit({ visitId });
        } catch (error) {
          if (cachedVisit) {
            syncVisitResponseToCache(queryClient, cachedVisit);
          }
          if (cachedDashboardTodayVisits.length > 0) {
            restoreDashboardTodayVisitCacheSnapshots(
              queryClient,
              cachedDashboardTodayVisits
            );
          }
          if (!cachedVisit && cachedDashboardTodayVisits.length === 0) {
            refreshVisitQueriesInBackground(queryClient);
          }

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        removeVisitFromCache(queryClient, data.visitId);
        removeDashboardTodayVisitFromCache(queryClient, data.visitId);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      AddToothTreatmentResponse,
      { visitId: string; body: AddToothTreatmentRequest; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();
    const addToothTreatment = useConvexMutation(
      convexApi.visits.addToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ visitId, body }) =>
        addToothTreatment({
          visitId,
          ...body,
          priceOverride: body.priceOverride ?? undefined
        }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponseToCache(queryClient, data.visit);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateToothTreatment: (
    options?: MutationCallbacks<
      UpdateToothTreatmentResponse,
      {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }
    >
  ) => {
    const queryClient = useQueryClient();
    const updateToothTreatment = useConvexMutation(
      convexApi.visits.updateToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ toothTreatmentId, body }) =>
        updateToothTreatment({
          visitToothTreatmentId: toothTreatmentId,
          ...body
        }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponseToCache(queryClient, data.visit);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      RemoveToothTreatmentResponse,
      { visitId: string; toothTreatmentId: string; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();
    const removeToothTreatment = useConvexMutation(
      convexApi.visits.removeToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ toothTreatmentId }) =>
        removeToothTreatment({ visitToothTreatmentId: toothTreatmentId }),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponseToCache(queryClient, data.visit);
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      SyncVisitInvoicesResponse,
      SyncVisitInvoicesRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useAsyncRequest({
      request: syncVisitInvoices,
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponsesToCache(queryClient, data.data);
        refreshVisitAndInvoiceQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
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
    const batchSyncVisits = useConvexMutation(convexApi.visits.batchSync);

    return useConvexMutationRequest({
      mutation: ({
        dentistContext: _dentistContext,
        preAppliedPatientPriceDelta: _preAppliedPatientPriceDelta,
        ...request
      }: BatchSyncRequest & {
        dentistContext?: BatchSyncDentistContext | null;
      }) => batchSyncVisits(request as Parameters<typeof batchSyncVisits>[0]),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncVisitResponsesToCache(queryClient, data.data);
        for (const visitId of variables.operations.deleteVisitIds ?? []) {
          removeVisitFromCache(queryClient, visitId);
          removeDashboardTodayVisitFromCache(queryClient, visitId);
        }
        refreshVisitQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const visits = hooks;
