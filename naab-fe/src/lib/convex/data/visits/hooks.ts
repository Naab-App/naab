import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { syncVisitInvoices } from '@/lib/convex/client-functions';
import {
  type VisitInvoiceBillingSnapshot,
  syncVisitBillingTotalsToInvoiceCaches
} from '@/lib/convex/data/invoices/optimistics';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticVisitCreate,
  applyOptimisticVisitUpdate,
  getDashboardTodayVisitCacheSnapshots,
  getVisitFromCache,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache,
  replaceOptimisticVisitCreate,
  replaceOptimisticVisitUpdate,
  restoreDashboardTodayVisitCacheSnapshots,
  rollbackOptimisticVisitCreate,
  syncVisitResponseToCache,
  syncVisitResponsesToCache
} from '@/lib/convex/data/visits/optimistics';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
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
  invalidateInvoiceConvexQueries,
  invalidateVisitConvexQueries,
  invalidateVisitDerivedConvexQueries
} from '@/lib/convex/optimistics';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

type CreateVisitCallbacks = MutationCallbacks<
  CreateVisitResponse,
  CreateVisitRequest,
  void
> & {
  onOptimistic?: (visit: VisitResponse, variables: CreateVisitRequest) => void;
};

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
    optimisticContext: _optimisticContext,
    ...rest
  } = body;

  return {
    ...rest,
    treatmentPlanId: treatmentPlanId ?? undefined,
    scheduledAt: parseOptionalTimestamp(scheduledAt),
    endTime: parseOptionalTimestamp(endTime)
  };
}

function toUpdateVisitArgs(visitId: string, body: UpdateVisitRequest) {
  const {
    treatmentPriceOverrides: _treatmentPriceOverrides,
    scheduledAt,
    endTime,
    patientArrived,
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
    patientArrived:
      patientArrived ??
      (patientArrivedAt === undefined ? undefined : patientArrivedAt !== null)
  };
}

function refreshVisitQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
}

function refreshVisitAndInvoiceQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
  void invalidateInvoiceConvexQueries(queryClient);
}

function refreshVisitDerivedQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitDerivedConvexQueries(queryClient);
}

export function useSyncOptimisticVisitInvoiceTotals(
  visits: VisitInvoiceBillingSnapshot[]
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    syncVisitBillingTotalsToInvoiceCaches(queryClient, visits);
  }, [queryClient, visits]);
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

  useCreateVisit: (options?: CreateVisitCallbacks) => {
    const queryClient = useQueryClient();
    const createVisit = useConvexMutation(convexApi.visits.create);
    const { onOptimistic, ...mutationOptions } = options ?? {};

    return useConvexMutationRequest({
      mutation: async (body: CreateVisitRequest) => {
        const optimisticVisit = applyOptimisticVisitCreate(queryClient, body);

        try {
          onOptimistic?.(optimisticVisit, body);
          const data = await createVisit(toCreateVisitArgs(body));
          replaceOptimisticVisitCreate(
            queryClient,
            optimisticVisit.id,
            data.visit
          );

          return data;
        } catch (error) {
          rollbackOptimisticVisitCreate(queryClient, optimisticVisit.id);
          refreshVisitQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...mutationOptions,
      onSuccess: async (data, variables, context) => {
        await mutationOptions.onSuccess?.(data, variables, context);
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
      mutation: async ({ visitId, body }: UpdateVisitMutationVariables) => {
        const optimisticUpdate = applyOptimisticVisitUpdate(
          queryClient,
          visitId,
          body
        );

        try {
          const data = await updateVisit(toUpdateVisitArgs(visitId, body));
          replaceOptimisticVisitUpdate(
            queryClient,
            optimisticUpdate,
            data.visit
          );

          return data;
        } catch (error) {
          optimisticUpdate.rollback();
          refreshVisitQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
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
      mutation: async ({ visitId, body }) => {
        const data = await addToothTreatment({
          visitId,
          ...body,
          priceOverride: body.priceOverride ?? undefined
        });
        syncVisitResponseToCache(queryClient, data.visit);
        syncVisitBillingTotalsToInvoiceCaches(queryClient, [data.visit]);

        return data;
      },
      ...options,
      onSuccess: async (data, variables, context) => {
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
      mutation: async ({ toothTreatmentId, body }) => {
        const data = await updateToothTreatment({
          visitToothTreatmentId: toothTreatmentId,
          ...body
        });
        syncVisitResponseToCache(queryClient, data.visit);
        syncVisitBillingTotalsToInvoiceCaches(queryClient, [data.visit]);

        return data;
      },
      ...options,
      onSuccess: async (data, variables, context) => {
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
      mutation: async ({ toothTreatmentId }) => {
        const data = await removeToothTreatment({
          visitToothTreatmentId: toothTreatmentId
        });
        syncVisitResponseToCache(queryClient, data.visit);
        syncVisitBillingTotalsToInvoiceCaches(queryClient, [data.visit]);

        return data;
      },
      ...options,
      onSuccess: async (data, variables, context) => {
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
        syncVisitResponsesToCache(queryClient, data.changedVisits);
        syncVisitBillingTotalsToInvoiceCaches(queryClient, data.changedVisits);
        const removedVisitIds =
          data.removedVisitIds ?? variables.operations.deleteVisitIds ?? [];
        for (const visitId of removedVisitIds) {
          removeVisitFromCache(queryClient, visitId);
          removeDashboardTodayVisitFromCache(queryClient, visitId);
        }
        refreshVisitDerivedQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
