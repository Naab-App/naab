import type { QueryClient } from '@tanstack/react-query';
import {
  invalidateDentistPatients,
  optimisticallyAdjustDentistPatientCount,
  optimisticallyAdjustOutstandingAmount,
  optimisticallyAdjustSalesStatsUnpaid,
  restoreDashboardStats,
  restoreDentistPatientCount,
  restoreSalesStats
} from '../dashboard/cache-utils';
import { dashboardKeys } from '../dashboard/keys';
import type {
  DashboardStatsResponse,
  SalesStatsResponse
} from '../dashboard/types';
import { invoicesKeys } from '../invoices/keys';
import type { InvoiceListItem, InvoiceListResponse } from '../invoices/types';
import { patientsKeys } from '../patients/keys';
import type { PatientListResponse, PatientResponse } from '../patients/types';
import { treatmentsKeys } from '../treatments/keys';
import type {
  TreatmentListResponse,
  TreatmentSummaryListResponse
} from '../treatments/types';
import { keys } from './keys';
import type {
  BatchSyncRequest,
  CreateVisitRequest,
  GetVisitsQueryParams,
  SyncVisitInvoicesResponse,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse,
  VisitStatus
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface VisitOptimisticContext {
  previousVisitLists: Map<string, VisitListResponse>;
  previousDentistPatientCounts: Map<string, number | undefined>;
  previousPatientDetail?: PatientResponse;
  previousVisitDetail?: VisitResponse;
  previousInvoiceLists?: [
    readonly unknown[],
    InvoiceListResponse | undefined
  ][];
  tempVisitId?: string;
}

export interface BatchSyncDentistContext {
  myDentistId: string | null;
  visitDentistId: string;
  commissionRate: number;
}

export interface BatchSyncOptimisticContext extends VisitOptimisticContext {
  previousDashboardStats?: DashboardStatsResponse;
  previousSalesStats?: SalesStatsResponse;
  previousPatientLists?: [
    readonly unknown[],
    PatientListResponse | undefined
  ][];
  previousBatchSyncPatientDetail?: PatientResponse;
}

function saveVisitLists(
  queryClient: QueryClient
): Map<string, VisitListResponse> {
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });

  return new Map(
    listQueries
      .filter(([, data]) => data !== undefined)
      .map(([queryKey, data]) => [
        JSON.stringify(queryKey),
        data as VisitListResponse
      ])
  );
}

function restoreVisitLists(
  queryClient: QueryClient,
  previousLists: Map<string, VisitListResponse>
): void {
  for (const [serializedKey, data] of previousLists) {
    const queryKey = JSON.parse(serializedKey) as readonly unknown[];
    queryClient.setQueryData(queryKey, data);
  }
}

function findVisitInCachedLists(
  previousLists: Map<string, VisitListResponse>,
  visitId: string
): VisitResponse | undefined {
  for (const [, listData] of previousLists) {
    const visit = listData.data.find((item) => item.id === visitId);
    if (visit) return visit;
  }

  return undefined;
}

function restoreDentistPatientCounts(
  queryClient: QueryClient,
  previousCounts: Map<string, number | undefined>
): void {
  for (const [dentistId, previousCount] of previousCounts) {
    restoreDentistPatientCount(queryClient, dentistId, previousCount);
  }
}

function updateAllVisitListFamilies(
  queryClient: QueryClient,
  updater: (old: VisitListResponse | undefined) => VisitListResponse | undefined
): void {
  queryClient.setQueriesData<VisitListResponse>(
    { queryKey: keys.lists() },
    updater
  );
}

export async function onMutateCreateVisit(
  queryClient: QueryClient,
  variables: CreateVisitRequest
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
  await queryClient.cancelQueries({
    queryKey: dashboardKeys.dentistPatients(variables.dentistId)
  });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();

  const cachedPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(variables.patientId)
  );
  const cachedPatientName = cachedPatientDetail?.fullName ?? null;
  const trimmedInputTitle =
    typeof variables.title === 'string' ? variables.title.trim() : '';
  const optimisticTitle =
    trimmedInputTitle.length > 0 ? trimmedInputTitle : cachedPatientName;

  const optimisticDentistName =
    Array.from(previousVisitLists.values())
      .flatMap((list) => list.data)
      .find((visit) => visit.dentistId === variables.dentistId)?.dentistName ??
    null;

  const optimisticVisit: VisitResponse = {
    id: crypto.randomUUID(),
    patientId: variables.patientId,
    dentistId: variables.dentistId,
    branchId: variables.branchId,
    organizationId: '',
    title: optimisticTitle,
    notes: variables.notes ?? null,
    treatmentPriceOverrides: {},
    status: 'draft',
    scheduledAt: variables.scheduledAt ?? null,
    endTime: variables.endTime ?? null,
    completedAt: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: optimisticDentistName,
    toothTreatments: [],
    stockItems: [],
    invoiceId: null,
    invoiceStatus: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    if (params?.patientId && params.patientId !== variables.patientId) {
      continue;
    }
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) return old;

      return { ...old, data: [optimisticVisit, ...old.data] };
    });
  }

  const previousCount = optimisticallyAdjustDentistPatientCount(
    queryClient,
    variables.dentistId,
    1
  );
  previousDentistPatientCounts.set(variables.dentistId, previousCount);

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    tempVisitId: optimisticVisit.id
  };
}

export async function onMutateUpdateVisit(
  queryClient: QueryClient,
  variables: UpdateVisitMutationVariables
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();
  const previousVisitDetail = queryClient.getQueryData<VisitResponse>(
    keys.detail(variables.visitId)
  );

  const existingVisit = findVisitInCachedLists(
    previousVisitLists,
    variables.visitId
  );

  const optimisticVisit = existingVisit
    ? {
        ...existingVisit,
        ...variables.body,
        updatedAt: new Date().toISOString()
      }
    : undefined;

  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });

  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;

    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) return old;

      let newData = old.data.map((item) =>
        item.id === variables.visitId
          ? {
              ...item,
              ...variables.body,
              updatedAt: new Date().toISOString()
            }
          : item
      );

      if (optimisticVisit) {
        let matches = true;
        if (params) {
          if (
            params.patientId &&
            params.patientId !== optimisticVisit.patientId
          ) {
            matches = false;
          }
          if (
            params.dentistId &&
            params.dentistId !== optimisticVisit.dentistId
          ) {
            matches = false;
          }
          if (params.status && params.status !== optimisticVisit.status) {
            matches = false;
          }
          if (params.date && optimisticVisit.scheduledAt) {
            const visitDate = optimisticVisit.scheduledAt.split('T')[0];
            if (visitDate !== params.date) {
              matches = false;
            }
          }
          if (params.start && optimisticVisit.scheduledAt) {
            if (optimisticVisit.scheduledAt < params.start) {
              matches = false;
            }
          }
          if (params.end && optimisticVisit.scheduledAt) {
            if (optimisticVisit.scheduledAt > params.end) {
              matches = false;
            }
          }
          if (
            params.excludeFinished &&
            ['completed', 'cancelled', 'no_show'].includes(
              optimisticVisit.status
            )
          ) {
            matches = false;
          }
        }

        if (!matches) {
          newData = newData.filter((v) => v.id !== variables.visitId);
        } else if (!old.data.some((v) => v.id === variables.visitId)) {
          newData.push(optimisticVisit as VisitResponse);
        }
      }

      return {
        ...old,
        data: newData
      };
    });
  }

  if (previousVisitDetail) {
    queryClient.setQueryData<VisitResponse>(keys.detail(variables.visitId), {
      ...previousVisitDetail,
      ...variables.body,
      updatedAt: new Date().toISOString()
    });
  }

  if (variables.body.dentistId) {
    const existingVisit = findVisitInCachedLists(
      previousVisitLists,
      variables.visitId
    );
    const oldDentistId = existingVisit?.dentistId;
    const newDentistId = variables.body.dentistId;

    if (oldDentistId && oldDentistId !== newDentistId) {
      await queryClient.cancelQueries({
        queryKey: dashboardKeys.dentistPatients(oldDentistId)
      });
      await queryClient.cancelQueries({
        queryKey: dashboardKeys.dentistPatients(newDentistId)
      });

      const previousOld = optimisticallyAdjustDentistPatientCount(
        queryClient,
        oldDentistId,
        -1
      );
      previousDentistPatientCounts.set(oldDentistId, previousOld);

      const previousNew = optimisticallyAdjustDentistPatientCount(
        queryClient,
        newDentistId,
        1
      );
      previousDentistPatientCounts.set(newDentistId, previousNew);
    }
  }

  let previousPatientDetail: PatientResponse | undefined;
  if (variables.body.status) {
    const existingVisit = findVisitInCachedLists(
      previousVisitLists,
      variables.visitId
    );
    const oldStatus: VisitStatus | undefined = existingVisit?.status;
    const newStatus: VisitStatus = variables.body.status as VisitStatus;
    const wasLate = oldStatus === 'late';
    const isNowLate = newStatus === 'late';

    if (wasLate !== isNowLate) {
      const patientKey = patientsKeys.detail(variables.patientId);
      previousPatientDetail =
        queryClient.getQueryData<PatientResponse>(patientKey);
      if (previousPatientDetail) {
        const currentCount = previousPatientDetail.lateVisitCount ?? 0;
        const delta = isNowLate ? 1 : -1;
        queryClient.setQueryData<PatientResponse>(patientKey, {
          ...previousPatientDetail,
          lateVisitCount: Math.max(0, currentCount + delta)
        });
      }
    }
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousPatientDetail,
    previousVisitDetail
  };
}

export async function onMutateDeleteVisit(
  queryClient: QueryClient,
  variables: { visitId: string; patientId: string }
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });
  await queryClient.cancelQueries({ queryKey: keys.detail(variables.visitId) });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();
  const previousVisitDetail = queryClient.getQueryData<VisitResponse>(
    keys.detail(variables.visitId)
  );

  const deletedVisit = findVisitInCachedLists(
    previousVisitLists,
    variables.visitId
  );

  updateAllVisitListFamilies(queryClient, (old) => {
    if (!old) return old;

    return {
      ...old,
      data: old.data.filter((item) => item.id !== variables.visitId)
    };
  });
  queryClient.removeQueries({ queryKey: keys.detail(variables.visitId) });

  if (deletedVisit) {
    await queryClient.cancelQueries({
      queryKey: dashboardKeys.dentistPatients(deletedVisit.dentistId)
    });
    const previousCount = optimisticallyAdjustDentistPatientCount(
      queryClient,
      deletedVisit.dentistId,
      -1
    );
    previousDentistPatientCounts.set(deletedVisit.dentistId, previousCount);
  }

  const relatedInvoiceId =
    deletedVisit?.invoiceId ?? previousVisitDetail?.invoiceId ?? null;
  let previousInvoiceLists:
    | [readonly unknown[], InvoiceListResponse | undefined][]
    | undefined;

  if (relatedInvoiceId) {
    await queryClient.cancelQueries({
      queryKey: invoicesKeys.lists(),
      exact: false
    });
    await queryClient.cancelQueries({
      queryKey: invoicesKeys.detail(relatedInvoiceId)
    });

    const invoiceListQueries = queryClient.getQueriesData<InvoiceListResponse>({
      queryKey: invoicesKeys.lists()
    });
    previousInvoiceLists = invoiceListQueries.map(
      ([key, data]) =>
        [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
    );

    queryClient.setQueriesData<InvoiceListResponse>(
      { queryKey: invoicesKeys.lists() },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.filter((inv) => inv.id !== relatedInvoiceId),
          meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
        };
      }
    );
    queryClient.removeQueries({
      queryKey: invoicesKeys.detail(relatedInvoiceId)
    });
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousVisitDetail,
    previousInvoiceLists
  };
}

export async function onMutateBatchSyncVisits(
  queryClient: QueryClient
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });

  return {
    previousVisitLists: saveVisitLists(queryClient),
    previousDentistPatientCounts: new Map<string, number | undefined>()
  };
}

export async function onMutateBatchSyncVisitsWithKpi(
  queryClient: QueryClient,
  variables: BatchSyncRequest,
  dentistContext: BatchSyncDentistContext | null
): Promise<BatchSyncOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();

  let previousDashboardStats: DashboardStatsResponse | undefined;
  let previousSalesStats: SalesStatsResponse | undefined;
  let previousPatientLists:
    | [readonly unknown[], PatientListResponse | undefined][]
    | undefined;
  let previousBatchSyncPatientDetail: PatientResponse | undefined;

  const isMyVisit =
    dentistContext &&
    dentistContext.myDentistId &&
    dentistContext.myDentistId === dentistContext.visitDentistId;

  if (variables.syncInvoices) {
    const priceDelta = calculateBatchSyncPriceDelta(
      queryClient,
      variables,
      previousVisitLists
    );
    // #region agent log
    fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '9a37d6'
      },
      body: JSON.stringify({
        sessionId: '9a37d6',
        runId: 'investigation-1',
        hypothesisId: 'H2',
        location: 'api/visits/cache-utils.ts:onMutateBatchSyncVisitsWithKpi',
        message: 'computed batch sync price delta',
        data: {
          priceDelta,
          addTreatments: variables.operations.addTreatments?.length ?? 0,
          removeTreatmentIds:
            variables.operations.removeTreatmentIds?.length ?? 0,
          updateTreatments: variables.operations.updateTreatments?.length ?? 0,
          syncInvoices: variables.syncInvoices ?? false,
          isMyVisit: Boolean(isMyVisit)
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion

    if (priceDelta !== 0) {
      if (isMyVisit) {
        const commissionedDelta =
          Math.round(
            ((priceDelta * dentistContext.commissionRate) / 100) * 100
          ) / 100;

        previousDashboardStats = await optimisticallyAdjustOutstandingAmount(
          queryClient,
          commissionedDelta
        );
        previousSalesStats = await optimisticallyAdjustSalesStatsUnpaid(
          queryClient,
          commissionedDelta
        );
      }

      const patientListsResult = await optimisticallyAdjustPatientTotalUnpaid(
        queryClient,
        variables.patientId,
        priceDelta
      );
      previousPatientLists = patientListsResult.previousPatientLists;
      previousBatchSyncPatientDetail = patientListsResult.previousPatientDetail;
    }
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousDashboardStats,
    previousSalesStats,
    previousPatientLists,
    previousBatchSyncPatientDetail
  };
}

function calculateBatchSyncPriceDelta(
  queryClient: QueryClient,
  variables: BatchSyncRequest,
  previousVisitLists: Map<string, VisitListResponse>
): number {
  let delta = 0;

  const treatmentPriceMap = getTreatmentPriceMap(queryClient);

  if (variables.operations.addTreatments) {
    for (const addTreatment of variables.operations.addTreatments) {
      const price =
        addTreatment.body.priceOverride ??
        treatmentPriceMap.get(addTreatment.body.treatmentId) ??
        0;
      delta += price;
    }
  }

  if (variables.operations.removeTreatmentIds) {
    for (const treatmentId of variables.operations.removeTreatmentIds) {
      const price = findTreatmentPriceInVisits(previousVisitLists, treatmentId);
      // #region agent log
      fetch(
        'http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Debug-Session-Id': '9a37d6'
          },
          body: JSON.stringify({
            sessionId: '9a37d6',
            runId: 'investigation-1',
            hypothesisId: 'H2',
            location: 'api/visits/cache-utils.ts:calculateBatchSyncPriceDelta',
            message: 'remove treatment price resolved',
            data: { treatmentId, resolvedPrice: price },
            timestamp: Date.now()
          })
        }
      ).catch(() => {});
      // #endregion
      delta -= price;
    }
  }

  if (variables.operations.updateTreatments) {
    for (const updateTreatment of variables.operations.updateTreatments) {
      const oldPrice = findTreatmentPriceInVisits(
        previousVisitLists,
        updateTreatment.toothTreatmentId
      );
      const newPrice = updateTreatment.priceOverride ?? oldPrice;
      delta += newPrice - oldPrice;
    }
  }

  // #region agent log
  fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': '9a37d6'
    },
    body: JSON.stringify({
      sessionId: '9a37d6',
      runId: 'investigation-1',
      hypothesisId: 'H2',
      location: 'api/visits/cache-utils.ts:calculateBatchSyncPriceDelta',
      message: 'final batch sync delta',
      data: {
        delta,
        addTreatments: variables.operations.addTreatments?.length ?? 0,
        removeTreatmentIds:
          variables.operations.removeTreatmentIds?.length ?? 0,
        updateTreatments: variables.operations.updateTreatments?.length ?? 0
      },
      timestamp: Date.now()
    })
  }).catch(() => {});
  // #endregion

  return delta;
}

interface PatientOptimisticResult {
  previousPatientLists: [readonly unknown[], PatientListResponse | undefined][];
  previousPatientDetail: PatientResponse | undefined;
}

interface PatientFinancials {
  totalUnpaid: number;
  totalPaid: number;
  availableBalance: number;
}

function adjustPatientFinancials(
  current: PatientFinancials,
  delta: number
): PatientFinancials {
  let nextUnpaid = Math.max(0, current.totalUnpaid);
  let nextPaid = Math.max(0, current.totalPaid);
  let nextAvailableBalance = Math.max(0, current.availableBalance);

  if (delta > 0) {
    const consumedFromBalance = Math.min(nextAvailableBalance, delta);
    nextAvailableBalance -= consumedFromBalance;
    nextPaid += consumedFromBalance;
    const remainingDelta = delta - consumedFromBalance;
    if (remainingDelta > 0) {
      nextUnpaid += remainingDelta;
    }
  } else if (delta < 0) {
    const reduction = Math.abs(delta);
    const reducedFromUnpaid = Math.min(nextUnpaid, reduction);
    nextUnpaid -= reducedFromUnpaid;
    const remainingReduction = reduction - reducedFromUnpaid;
    if (remainingReduction > 0) {
      const reducedFromPaid = Math.min(nextPaid, remainingReduction);
      nextPaid -= reducedFromPaid;
      nextAvailableBalance += reducedFromPaid;
    }
  }

  return {
    totalUnpaid: Math.max(0, nextUnpaid),
    totalPaid: Math.max(0, nextPaid),
    availableBalance: Math.max(0, nextAvailableBalance)
  };
}

async function optimisticallyAdjustPatientTotalUnpaid(
  queryClient: QueryClient,
  patientId: string,
  delta: number
): Promise<PatientOptimisticResult> {
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.detail(patientId)
  });

  const patientListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });
  const previousPatientLists = patientListQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], PatientListResponse | undefined]
  );

  const previousPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((patient) => {
          if (patient.id !== patientId) return patient;

          const currentUnpaid = parseNumeric(patient.totalUnpaid);
          const currentPaid = parseNumeric(patient.totalPaid);
          const currentAvailableBalance = parseNumeric(
            patient.availableBalance
          );
          const nextFinancials = adjustPatientFinancials(
            {
              totalUnpaid: currentUnpaid,
              totalPaid: currentPaid,
              availableBalance: currentAvailableBalance
            },
            delta
          );

          return {
            ...patient,
            totalUnpaid: nextFinancials.totalUnpaid,
            totalPaid: nextFinancials.totalPaid,
            availableBalance: nextFinancials.availableBalance
          };
        })
      };
    }
  );

  if (previousPatientDetail) {
    const currentUnpaid = parseNumeric(previousPatientDetail.totalUnpaid);
    const currentPaid = parseNumeric(previousPatientDetail.totalPaid);
    const currentAvailableBalance = parseNumeric(
      (
        previousPatientDetail as PatientResponse & {
          availableBalance?: number;
        }
      ).availableBalance ?? 0
    );
    const nextFinancials = adjustPatientFinancials(
      {
        totalUnpaid: currentUnpaid,
        totalPaid: currentPaid,
        availableBalance: currentAvailableBalance
      },
      delta
    );

    queryClient.setQueryData<PatientResponse>(patientsKeys.detail(patientId), {
      ...previousPatientDetail,
      totalUnpaid: nextFinancials.totalUnpaid,
      totalPaid: nextFinancials.totalPaid,
      availableBalance: nextFinancials.availableBalance
    });
    // #region agent log
    fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '9a37d6'
      },
      body: JSON.stringify({
        sessionId: '9a37d6',
        runId: 'investigation-1',
        hypothesisId: 'H3',
        location:
          'api/visits/cache-utils.ts:optimisticallyAdjustPatientTotalUnpaid',
        message: 'optimistic patient detail unpaid update',
        data: {
          patientId,
          delta,
          currentUnpaid,
          newUnpaid: nextFinancials.totalUnpaid,
          currentPaid,
          newPaid: nextFinancials.totalPaid,
          currentAvailableBalance,
          newAvailableBalance: nextFinancials.availableBalance
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }

  return {
    previousPatientLists,
    previousPatientDetail
  };
}

function getTreatmentPriceMap(queryClient: QueryClient): Map<string, number> {
  const priceMap = new Map<string, number>();

  const treatmentQueries = queryClient.getQueriesData<TreatmentListResponse>({
    queryKey: treatmentsKeys.lists()
  });

  for (const [, data] of treatmentQueries) {
    if (!data?.data) continue;
    for (const treatment of data.data) {
      priceMap.set(treatment.id, parseNumeric(treatment.price));
    }
  }

  const treatmentSummaryQueries =
    queryClient.getQueriesData<TreatmentSummaryListResponse>({
      queryKey: treatmentsKeys.summaries()
    });

  for (const [, data] of treatmentSummaryQueries) {
    if (!data?.data) continue;
    for (const treatment of data.data) {
      priceMap.set(treatment.id, parseNumeric(treatment.price));
    }
  }

  return priceMap;
}

function findTreatmentPriceInVisits(
  visitLists: Map<string, VisitListResponse>,
  toothTreatmentId: string
): number {
  for (const [, listData] of visitLists) {
    for (const visit of listData.data) {
      const treatment = visit.toothTreatments.find(
        (t) => t.id === toothTreatmentId
      );
      if (treatment) {
        return parseNumeric(treatment.effectivePrice);
      }
    }
  }

  return 0;
}

export function onErrorVisit(
  queryClient: QueryClient,
  patientId: string | undefined,
  visitId: string | undefined,
  context: VisitOptimisticContext | undefined
): void {
  if (!context) return;

  restoreVisitLists(queryClient, context.previousVisitLists);
  restoreDentistPatientCounts(
    queryClient,
    context.previousDentistPatientCounts
  );

  if (context.previousVisitDetail && visitId) {
    queryClient.setQueryData(keys.detail(visitId), context.previousVisitDetail);
  }

  if (context.previousPatientDetail && patientId) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatientDetail
    );
  }

  if (context.previousInvoiceLists) {
    for (const [key, data] of context.previousInvoiceLists) {
      queryClient.setQueryData(key, data);
    }
  }
}

export function onErrorBatchSyncWithKpi(
  queryClient: QueryClient,
  patientId: string | undefined,
  context: BatchSyncOptimisticContext | undefined
): void {
  if (!context) return;

  onErrorVisit(queryClient, patientId, undefined, context);

  restoreDashboardStats(queryClient, context.previousDashboardStats);
  restoreSalesStats(queryClient, context.previousSalesStats);

  if (context.previousPatientLists) {
    for (const [key, data] of context.previousPatientLists) {
      queryClient.setQueryData(key, data);
    }
  }

  if (context.previousBatchSyncPatientDetail && patientId) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousBatchSyncPatientDetail
    );
  }
}

export function setVisitFromResponse(
  queryClient: QueryClient,
  visitId: string,
  data: VisitResponse
): void {
  queryClient.setQueryData<VisitResponse>(keys.detail(visitId), data);
  updateAllVisitListFamilies(queryClient, (old) => {
    if (!old) return old;

    return {
      ...old,
      data: old.data.map((visit) => (visit.id === visitId ? data : visit))
    };
  });
}

export function setVisitCreatedFromResponse(
  queryClient: QueryClient,
  tempVisitId: string,
  data: VisitResponse,
  patientId: string
): void {
  queryClient.setQueryData<VisitResponse>(keys.detail(data.id), data);
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    if (params?.patientId && params.patientId !== patientId) {
      continue;
    }
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((visit) => (visit.id === tempVisitId ? data : visit))
      };
    });
  }
}

export function onSettledVisit(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string,
  _error?: Error | null,
  _forceInvalidate?: boolean
): void {
  const shouldRefetchPatientsImmediately = !_forceInvalidate;
  const patientRefetchType = shouldRefetchPatientsImmediately
    ? 'active'
    : 'none';

  // #region agent log
  fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': '9a37d6'
    },
    body: JSON.stringify({
      sessionId: '9a37d6',
      runId: 'investigation-1',
      hypothesisId: 'H4',
      location: 'api/visits/cache-utils.ts:onSettledVisit',
      message: 'invalidating visit-related queries',
      data: {
        patientId,
        visitId: visitId ?? null,
        forceInvalidate: Boolean(_forceInvalidate),
        patientRefetchType
      },
      timestamp: Date.now()
    })
  }).catch(() => {});
  // #endregion
  queryClient.invalidateQueries({ queryKey: keys.lists() });

  if (visitId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
  }

  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });

  queryClient.invalidateQueries({
    queryKey: patientsKeys.lists(),
    refetchType: patientRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: patientsKeys.summaries(),
    refetchType: patientRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: patientsKeys.infiniteSummaries(),
    refetchType: patientRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: patientsKeys.detail(patientId),
    refetchType: patientRefetchType
  });

  queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
  queryClient.invalidateQueries({ queryKey: invoicesKeys.details() });

  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  invalidateDentistPatients(queryClient);
}

export function onSettledSyncVisitInvoices(
  queryClient: QueryClient,
  patientId: string
): void {
  onSettledVisit(queryClient, patientId, undefined, undefined, true);
  queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
}

export function seedInvoiceCachesFromSyncedVisits(
  queryClient: QueryClient,
  syncedVisits: SyncVisitInvoicesResponse['data']
): void {
  const visitTreatmentsMap = new Map<
    string,
    {
      treatments: Array<{
        id: string;
        treatmentName: string;
        toothNumber: number;
        effectivePrice: string;
      }>;
      totalPrice: number;
    }
  >();

  for (const visit of syncedVisits) {
    if (visit.toothTreatments.length === 0) {
      continue;
    }
    visitTreatmentsMap.set(visit.id, {
      treatments: visit.toothTreatments.map((treatment) => ({
        id: treatment.id,
        treatmentName: treatment.treatmentName,
        toothNumber: treatment.toothNumber,
        effectivePrice: String(treatment.effectivePrice)
      })),
      totalPrice: parseNumeric(visit.totalPrice)
    });
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          const visitId = (invoice as InvoiceListItem).visitId;
          if (!visitId) return invoice;

          const visitData = visitTreatmentsMap.get(visitId);
          if (!visitData) return invoice;

          // #region agent log
          fetch(
            'http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': '9a37d6'
              },
              body: JSON.stringify({
                sessionId: '9a37d6',
                runId: 'investigation-1',
                hypothesisId: 'H5',
                location:
                  'api/visits/cache-utils.ts:seedInvoiceCachesFromSyncedVisits',
                message: 'seeding invoice cache from synced visit',
                data: {
                  invoiceId: invoice.id,
                  visitId,
                  visitTotalPrice: visitData.totalPrice,
                  invoicePaidAmount: parseNumeric(invoice.paidAmount),
                  computedBalance: Math.max(
                    0,
                    visitData.totalPrice - parseNumeric(invoice.paidAmount)
                  )
                },
                timestamp: Date.now()
              })
            }
          ).catch(() => {});
          // #endregion

          return {
            ...invoice,
            treatments: visitData.treatments,
            totalAmount: String(visitData.totalPrice),
            balance: String(
              Math.max(
                0,
                visitData.totalPrice - parseNumeric(invoice.paidAmount)
              )
            )
          };
        })
      };
    }
  );
}

function invalidateVisitDetail(
  queryClient: QueryClient,
  visitId: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
}

function invalidateToothHistory(
  queryClient: QueryClient,
  patientId: string
): void {
  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });
}

function invalidateVisitRelatedDashboard(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  invalidateDentistPatients(queryClient);
}

export function setVisitListDataFromBatchSync(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey, existingData] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    if (params?.patientId !== patientId) {
      continue;
    }
    const listData: VisitListResponse = {
      data: visits,
      meta: existingData?.meta ?? {
        page: 1,
        limit: 10,
        total: visits.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false
      }
    };
    queryClient.setQueryData<VisitListResponse>(queryKey, listData);
  }
}

export function invalidateVisitDomain(
  queryClient: QueryClient,
  patientId?: string,
  visitId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
  if (visitId) {
    invalidateVisitDetail(queryClient, visitId);
  }
  if (patientId) {
    invalidateToothHistory(queryClient, patientId);
    queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
    queryClient.invalidateQueries({
      queryKey: patientsKeys.infiniteSummaries()
    });
    queryClient.invalidateQueries({
      queryKey: patientsKeys.detail(patientId)
    });
  }
  invalidateVisitRelatedDashboard(queryClient);
}

export const invalidateVisitsAndHistory = invalidateVisitDomain;
