import { useEffect, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { syncVisitInvoices } from '@/lib/convex/client-functions';
import {
  type VisitInvoiceBillingSnapshot,
  applyOptimisticVisitDeleteBilling,
  syncCrossEntityBillingFromVisits
} from '@/lib/convex/data/invoices/optimistics';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  type InvoiceBillingBeforeState,
  applyDeleteStatImpactsForVisitDeletes,
  applyInvoiceDeleteStatImpacts,
  applyStatImpacts,
  captureInvoiceBillingBeforeState,
  collectBillingSyncTreasuryStatImpactsFromBefore,
  invalidateStatQueriesInBackground,
  mapVisitToInvoiceDeleteFallback,
  mergeStatOptimisticSnapshots,
  mergeStatSnapshotIntoRollback
} from '@/lib/convex/data/statistics/optimistics';
import { syncTreatmentPlanVisitsFromCache } from '@/lib/convex/data/treatment-plans/optimistics';
import {
  applyOptimisticBatchSyncVisits,
  applyOptimisticVisitCreate,
  applyOptimisticVisitPriceDelta,
  applyOptimisticVisitUpdate,
  collectCachedVisitsForPatient,
  getDashboardTodayVisitCacheSnapshots,
  getToothTreatmentPriceDelta,
  getVisitFromCache,
  removeDashboardTodayVisitFromCache,
  removeVisitFromCache,
  replaceOptimisticVisitCreate,
  replaceOptimisticVisitUpdate,
  restoreDashboardTodayVisitCacheSnapshots,
  syncOptimisticPatientVisitsToCache,
  syncOptimisticToothHistoryAfterVisitUpdate,
  syncOptimisticToothHistoryFromVisits,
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
import { getFunctionName } from 'convex/server';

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
  invalidateStatQueriesInBackground(queryClient);
}

function refreshVisitAndInvoiceQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
  void invalidateInvoiceConvexQueries(queryClient);
  invalidateStatQueriesInBackground(queryClient);
}

function refreshVisitDerivedQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitDerivedConvexQueries(queryClient);
  invalidateStatQueriesInBackground(queryClient);
}

function runBillingSyncWithTreasuryStats(
  queryClient: QueryClient,
  visits: VisitInvoiceBillingSnapshot[]
) {
  const before = captureInvoiceBillingBeforeState(queryClient, visits);
  const syncSnap = syncCrossEntityBillingFromVisits(queryClient, visits);
  const treasuryImpacts = collectBillingSyncTreasuryStatImpactsFromBefore(
    queryClient,
    before
  );
  const treasurySnap =
    treasuryImpacts.length > 0
      ? applyStatImpacts(queryClient, treasuryImpacts)
      : null;
  if (syncSnap && treasurySnap) {
    return mergeStatOptimisticSnapshots(syncSnap, treasurySnap);
  }

  return syncSnap ?? treasurySnap;
}

function shouldRemoveInvoiceTreasuryOnVisitDelete(
  queryClient: QueryClient,
  visit: Pick<VisitResponse, 'id' | 'invoiceId' | 'treatmentPlanId'>
): boolean {
  if (!visit.invoiceId) {
    return false;
  }
  if (!visit.treatmentPlanId) {
    return true;
  }

  const visitListQueryName = getFunctionName(convexApi.visits.listDetailed);
  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === visitListQueryName
  });
  let planVisitCount = 0;

  for (const query of listQueries) {
    const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
    for (const row of list?.data ?? []) {
      if (row.treatmentPlanId === visit.treatmentPlanId) {
        planVisitCount += 1;
      }
    }
  }

  return planVisitCount <= 1;
}

function mergeTreasuryStatsFromBeforeIntoOptimisticPriceDelta(
  queryClient: QueryClient,
  before: InvoiceBillingBeforeState,
  optimisticPriceDelta: { rollback: () => void }
) {
  const treasuryImpacts = collectBillingSyncTreasuryStatImpactsFromBefore(
    queryClient,
    before
  );
  if (treasuryImpacts.length === 0) {
    return optimisticPriceDelta;
  }

  const treasurySnap = applyStatImpacts(queryClient, treasuryImpacts);

  return {
    rollback: mergeStatSnapshotIntoRollback(
      optimisticPriceDelta.rollback,
      treasurySnap
    )
  };
}

export function useSyncOptimisticVisitInvoiceTotals(
  visits: VisitResponse[],
  patientId?: string | null
) {
  const queryClient = useQueryClient();
  const lastSyncedSignatureRef = useRef('');

  useEffect(() => {
    const signature = visits
      .map(
        (visit) =>
          `${visit.id}:${visit.updatedAt}:${visit.totalPrice}:${visit.toothTreatments.length}:${visit.toothTreatments.map((treatment) => treatment.id).join(',')}`
      )
      .join('|');

    if (signature === lastSyncedSignatureRef.current) {
      return;
    }

    lastSyncedSignatureRef.current = signature;
    if (patientId) {
      syncOptimisticPatientVisitsToCache(queryClient, patientId, visits);
      syncOptimisticToothHistoryFromVisits(queryClient, patientId, visits);
    }
    runBillingSyncWithTreasuryStats(queryClient, visits);
  }, [queryClient, patientId, visits]);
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
        const optimisticCreate = applyOptimisticVisitCreate(queryClient, body);

        try {
          onOptimistic?.(optimisticCreate.visit, body);
          const data = await createVisit(toCreateVisitArgs(body));
          replaceOptimisticVisitCreate(
            queryClient,
            optimisticCreate.visit.id,
            data.visit
          );

          return data;
        } catch (error) {
          optimisticCreate.rollback();
          refreshVisitQueriesInBackground(queryClient);
          void invalidateInvoiceConvexQueries(queryClient);

          throw error;
        }
      },
      ...mutationOptions,
      onSuccess: async (data, variables, context) => {
        refreshVisitDerivedQueriesInBackground(queryClient);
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
        refreshVisitDerivedQueriesInBackground(queryClient);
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
        const billingBefore = cachedVisit
          ? captureInvoiceBillingBeforeState(queryClient, [cachedVisit])
          : null;
        const willRemoveInvoice =
          cachedVisit !== null &&
          cachedVisit !== undefined &&
          shouldRemoveInvoiceTreasuryOnVisitDelete(queryClient, cachedVisit);
        const visitDeleteFallback = cachedVisit
          ? mapVisitToInvoiceDeleteFallback(cachedVisit)
          : null;
        const deleteStatSnapshot =
          willRemoveInvoice && visitDeleteFallback
            ? applyInvoiceDeleteStatImpacts(
                queryClient,
                visitDeleteFallback.invoiceId,
                visitDeleteFallback
              )
            : null;
        let optimisticDeleteBilling = applyOptimisticVisitDeleteBilling(
          queryClient,
          visitId
        );
        if (billingBefore && !willRemoveInvoice) {
          optimisticDeleteBilling =
            mergeTreasuryStatsFromBeforeIntoOptimisticPriceDelta(
              queryClient,
              billingBefore,
              optimisticDeleteBilling
            );
        }
        const rollback = deleteStatSnapshot
          ? mergeStatSnapshotIntoRollback(
              optimisticDeleteBilling.rollback,
              deleteStatSnapshot
            )
          : optimisticDeleteBilling.rollback;
        removeVisitFromCache(queryClient, visitId);
        removeDashboardTodayVisitFromCache(queryClient, visitId);

        try {
          return await deleteVisit({ visitId });
        } catch (error) {
          rollback();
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
          void invalidateInvoiceConvexQueries(queryClient);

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
        const cachedVisit = getVisitFromCache(queryClient, visitId);
        const billingBefore = cachedVisit
          ? captureInvoiceBillingBeforeState(queryClient, [cachedVisit])
          : null;
        const effectivePrice = body.priceOverride ?? 0;
        let optimisticPriceDelta = cachedVisit
          ? applyOptimisticVisitPriceDelta(
              queryClient,
              visitId,
              getToothTreatmentPriceDelta(cachedVisit, {
                type: 'add',
                effectivePrice
              })
            )
          : null;
        if (billingBefore && optimisticPriceDelta) {
          optimisticPriceDelta =
            mergeTreasuryStatsFromBeforeIntoOptimisticPriceDelta(
              queryClient,
              billingBefore,
              optimisticPriceDelta
            );
        }

        try {
          const data = await addToothTreatment({
            visitId,
            ...body,
            priceOverride: body.priceOverride ?? undefined
          });
          syncVisitResponseToCache(queryClient, data.visit);
          runBillingSyncWithTreasuryStats(queryClient, [data.visit]);

          return data;
        } catch (error) {
          optimisticPriceDelta?.rollback();
          refreshVisitQueriesInBackground(queryClient);
          void invalidateInvoiceConvexQueries(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncOptimisticToothHistoryAfterVisitUpdate(
          queryClient,
          variables.patientId,
          data.visit
        );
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
      mutation: async ({ visitId, toothTreatmentId, body }) => {
        const cachedVisit = getVisitFromCache(queryClient, visitId);
        const billingBefore = cachedVisit
          ? captureInvoiceBillingBeforeState(queryClient, [cachedVisit])
          : null;
        const effectivePrice = body.priceOverride ?? 0;
        let optimisticPriceDelta =
          cachedVisit && body.priceOverride !== undefined
            ? applyOptimisticVisitPriceDelta(
                queryClient,
                visitId,
                getToothTreatmentPriceDelta(cachedVisit, {
                  type: 'update',
                  toothTreatmentId,
                  effectivePrice
                })
              )
            : null;
        if (billingBefore && optimisticPriceDelta) {
          optimisticPriceDelta =
            mergeTreasuryStatsFromBeforeIntoOptimisticPriceDelta(
              queryClient,
              billingBefore,
              optimisticPriceDelta
            );
        }

        try {
          const data = await updateToothTreatment({
            visitToothTreatmentId: toothTreatmentId,
            ...body
          });
          syncVisitResponseToCache(queryClient, data.visit);
          runBillingSyncWithTreasuryStats(queryClient, [data.visit]);

          return data;
        } catch (error) {
          optimisticPriceDelta?.rollback();
          refreshVisitQueriesInBackground(queryClient);
          void invalidateInvoiceConvexQueries(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncOptimisticToothHistoryAfterVisitUpdate(
          queryClient,
          variables.patientId,
          data.visit
        );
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
      mutation: async ({ visitId, toothTreatmentId }) => {
        const cachedVisit = getVisitFromCache(queryClient, visitId);
        const billingBefore = cachedVisit
          ? captureInvoiceBillingBeforeState(queryClient, [cachedVisit])
          : null;
        let optimisticPriceDelta = cachedVisit
          ? applyOptimisticVisitPriceDelta(
              queryClient,
              visitId,
              getToothTreatmentPriceDelta(cachedVisit, {
                type: 'remove',
                toothTreatmentId
              })
            )
          : null;
        if (billingBefore && optimisticPriceDelta) {
          optimisticPriceDelta =
            mergeTreasuryStatsFromBeforeIntoOptimisticPriceDelta(
              queryClient,
              billingBefore,
              optimisticPriceDelta
            );
        }

        try {
          const data = await removeToothTreatment({
            visitToothTreatmentId: toothTreatmentId
          });
          syncVisitResponseToCache(queryClient, data.visit);
          runBillingSyncWithTreasuryStats(queryClient, [data.visit]);

          return data;
        } catch (error) {
          optimisticPriceDelta?.rollback();
          refreshVisitQueriesInBackground(queryClient);
          void invalidateInvoiceConvexQueries(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncOptimisticToothHistoryAfterVisitUpdate(
          queryClient,
          variables.patientId,
          data.visit
        );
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
      mutation: async ({
        dentistContext: _dentistContext,
        preAppliedPatientPriceDelta: _preAppliedPatientPriceDelta,
        optimisticVisits,
        ...request
      }: BatchSyncRequest & {
        dentistContext?: BatchSyncDentistContext | null;
      }) => {
        const deleteVisitIds = request.operations.deleteVisitIds ?? [];
        const visitDeleteFallbacks = deleteVisitIds.flatMap((visitId) => {
          const visit =
            optimisticVisits?.find((item) => item.id === visitId) ??
            getVisitFromCache(queryClient, visitId);
          if (!visit) {
            return [];
          }

          const fallback = mapVisitToInvoiceDeleteFallback(visit);

          return fallback ? [fallback] : [];
        });
        const deleteStatSnapshot =
          deleteVisitIds.length > 0 && visitDeleteFallbacks.length > 0
            ? applyDeleteStatImpactsForVisitDeletes(queryClient, {
                deleteVisitIds,
                visits: visitDeleteFallbacks,
                shouldRemoveInvoice: (visit) => {
                  if (!visit.id) {
                    return false;
                  }

                  return shouldRemoveInvoiceTreasuryOnVisitDelete(queryClient, {
                    id: visit.id,
                    invoiceId: visit.invoiceId,
                    treatmentPlanId: visit.treatmentPlanId ?? null
                  });
                }
              })
            : null;
        const optimisticBatch =
          optimisticVisits && optimisticVisits.length > 0
            ? applyOptimisticBatchSyncVisits(
                queryClient,
                optimisticVisits,
                request.operations
              )
            : null;
        const rollback = deleteStatSnapshot
          ? mergeStatSnapshotIntoRollback(
              optimisticBatch?.rollback,
              deleteStatSnapshot
            )
          : optimisticBatch?.rollback;

        try {
          return await batchSyncVisits(
            request as Parameters<typeof batchSyncVisits>[0]
          );
        } catch (error) {
          rollback?.();
          refreshVisitQueriesInBackground(queryClient);
          void invalidateInvoiceConvexQueries(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        for (const createVisit of variables.operations.createVisits ?? []) {
          if (!createVisit.clientTempId) {
            continue;
          }

          removeVisitFromCache(queryClient, createVisit.clientTempId);
          removeDashboardTodayVisitFromCache(
            queryClient,
            createVisit.clientTempId
          );
        }
        syncVisitResponsesToCache(queryClient, data.changedVisits);
        runBillingSyncWithTreasuryStats(queryClient, data.changedVisits);
        const affectedPlanIds = new Set(
          data.changedVisits.flatMap((visit) =>
            visit.treatmentPlanId ? [visit.treatmentPlanId] : []
          )
        );
        for (const treatmentPlanId of affectedPlanIds) {
          syncTreatmentPlanVisitsFromCache(queryClient, treatmentPlanId);
        }
        const removedVisitIds =
          data.removedVisitIds ?? variables.operations.deleteVisitIds ?? [];
        for (const visitId of removedVisitIds) {
          removeVisitFromCache(queryClient, visitId);
          removeDashboardTodayVisitFromCache(queryClient, visitId);
        }
        syncOptimisticToothHistoryFromVisits(
          queryClient,
          variables.patientId,
          collectCachedVisitsForPatient(queryClient, variables.patientId)
        );
        refreshVisitDerivedQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
