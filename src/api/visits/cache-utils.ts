import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import {
  calculateCommissionShare,
  resolveDentistCommissionRate,
  resolveViewerDentistContext
} from '../common/financial-context';
import {
  invalidateDentistPatients,
  invalidateSalesRelatedStats,
  optimisticallyAdjustCashFlowIncomeEntries,
  optimisticallyAdjustDentistPatientCount,
  optimisticallyAdjustOutstandingAmount,
  optimisticallyAdjustSalesStatsUnpaid,
  optimisticallyReduceRevenueAndOutstanding,
  optimisticallyReduceSalesStats,
  restoreCashFlowIncome,
  restoreDashboardStats,
  restoreDentistPatientCount,
  restoreSalesStats
} from '../dashboard/cache-utils';
import { dashboardKeys } from '../dashboard/keys';
import type {
  CashFlowResponse,
  DashboardStatsResponse,
  DashboardStockOverviewResponse,
  SalesStatsResponse
} from '../dashboard/types';
import { dentistsKeys } from '../dentists/keys';
import type {
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse
} from '../dentists/types';
import { invoicesKeys } from '../invoices/keys';
import type {
  InvoiceListItem,
  InvoiceListResponse,
  InvoicePayment,
  InvoiceResponse
} from '../invoices/types';
import { patientsKeys } from '../patients/keys';
import type {
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse
} from '../patients/types';
import {
  applyBranchStockQuantityToStockCaches,
  applyOptimisticBranchStockQuantityToOverview
} from '../stock/cache-utils';
import { stockKeys } from '../stock/keys';
import type { StockItemListResponse, StockItemResponse } from '../stock/types';
import {
  type TreasuryOptimisticContext,
  invalidateTreasuryQueries,
  optimisticallyReduceTreasuryTotals,
  restoreTreasuryQueries,
  saveTreasuryQueries
} from '../treasury/cache-utils';
import { treatmentsKeys } from '../treatments/keys';
import type {
  TreatmentListResponse,
  TreatmentSummaryListResponse
} from '../treatments/types';
import { keys } from './keys';
import type {
  BatchSyncOperations,
  BatchSyncRequest,
  CreateVisitRequest,
  GetVisitsQueryParams,
  SyncVisitInvoicesResponse,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse,
  VisitStockItemResponse
} from './types';
import { BALANCE_SYSTEM_ENABLED } from '@/constants/core/feature-flags';
import { parseNumeric } from '@/utils/common/currency';

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface VisitOptimisticContext {
  previousVisitLists: Map<string, VisitListResponse>;
  previousDentistPatientCounts: Map<string, number | undefined>;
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
  previousCashFlowWeekly?: CashFlowResponse;
  previousCashFlowMonthly?: CashFlowResponse;
  previousPatientLists?: [
    readonly unknown[],
    PatientListResponse | undefined
  ][];
  previousBatchSyncPatientDetail?: PatientResponse;
  previousStockOverview?: DashboardStockOverviewResponse;
  previousTreasury?: TreasuryOptimisticContext;
}

interface PatientNameItem {
  id: string;
  fullName: string;
}

interface DentistNameItem {
  id: string;
  user?: {
    name?: string | null;
  } | null;
}

const DEFAULT_VISIT_DURATION_MINUTES = 15;
const FINISHED_VISIT_STATUSES = new Set<VisitResponse['status']>([
  'completed',
  'cancelled'
]);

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

function findPatientName(
  items: PatientNameItem[] | undefined,
  patientId: string
): string | null {
  const fullName = items
    ?.find((item) => item.id === patientId)
    ?.fullName?.trim();

  return fullName || null;
}

function findDentistName(
  items: DentistNameItem[] | undefined,
  dentistId: string
): string | null {
  const fullName = items
    ?.find((item) => item.id === dentistId)
    ?.user?.name?.trim();

  return fullName || null;
}

function resolveOptimisticPatientName(
  queryClient: QueryClient,
  patientId: string
): string | null {
  const patientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );
  const detailName = patientDetail?.fullName?.trim();

  if (detailName) {
    return detailName;
  }

  const patientLists = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });
  for (const [, data] of patientLists) {
    const patientName = findPatientName(data?.data, patientId);
    if (patientName) {
      return patientName;
    }
  }

  const patientSummaries =
    queryClient.getQueriesData<PatientSummaryListResponse>({
      queryKey: patientsKeys.summaries()
    });
  for (const [, data] of patientSummaries) {
    const patientName = findPatientName(data?.data, patientId);
    if (patientName) {
      return patientName;
    }
  }

  const patientInfiniteSummaries = queryClient.getQueriesData<
    InfiniteData<PatientSummaryListResponse>
  >({
    queryKey: patientsKeys.infiniteSummaries()
  });
  for (const [, data] of patientInfiniteSummaries) {
    for (const page of data?.pages ?? []) {
      const patientName = findPatientName(page.data, patientId);
      if (patientName) {
        return patientName;
      }
    }
  }

  return null;
}

function resolveOptimisticDentistName(
  queryClient: QueryClient,
  dentistId: string
): string | null {
  const dentistDetail = queryClient.getQueryData<DentistResponse>(
    dentistsKeys.detail(dentistId)
  );
  const detailName = dentistDetail?.user?.name?.trim();

  if (detailName) {
    return detailName;
  }

  const dentistLists = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });
  for (const [, data] of dentistLists) {
    const dentistName = findDentistName(data?.data, dentistId);
    if (dentistName) {
      return dentistName;
    }
  }

  const dentistSummaries =
    queryClient.getQueriesData<DentistSummaryListResponse>({
      queryKey: dentistsKeys.summaries()
    });
  for (const [, data] of dentistSummaries) {
    const dentistName = findDentistName(data?.data, dentistId);
    if (dentistName) {
      return dentistName;
    }
  }

  const dentistInfiniteSummaries = queryClient.getQueriesData<
    InfiniteData<DentistSummaryListResponse>
  >({
    queryKey: dentistsKeys.infiniteSummaries()
  });
  for (const [, data] of dentistInfiniteSummaries) {
    for (const page of data?.pages ?? []) {
      const dentistName = findDentistName(page.data, dentistId);
      if (dentistName) {
        return dentistName;
      }
    }
  }

  return null;
}

function resolveOptimisticVisitEndTime(
  scheduledAt: string | null | undefined,
  endTime: string | null | undefined
): string | null {
  if (endTime) {
    return endTime;
  }

  if (!scheduledAt) {
    return null;
  }

  const scheduledDate = new Date(scheduledAt);
  if (Number.isNaN(scheduledDate.getTime())) {
    return null;
  }

  return new Date(
    scheduledDate.getTime() + DEFAULT_VISIT_DURATION_MINUTES * 60000
  ).toISOString();
}

function buildOptimisticVisit(
  queryClient: QueryClient,
  variables: CreateVisitRequest
): VisitResponse {
  const trimmedTitle =
    typeof variables.title === 'string' ? variables.title.trim() : '';
  const resolvedTitle =
    trimmedTitle ||
    resolveOptimisticPatientName(queryClient, variables.patientId);

  return {
    id: crypto.randomUUID(),
    patientId: variables.patientId,
    dentistId: variables.dentistId,
    branchId: variables.branchId,
    treatmentPlanId: variables.treatmentPlanId ?? null,
    organizationId:
      queryClient.getQueryData<PatientResponse>(
        patientsKeys.detail(variables.patientId)
      )?.organizationId ?? '',
    title: resolvedTitle,
    notes: variables.notes ?? null,
    treatmentPriceOverrides: variables.treatmentPriceOverrides ?? {},
    status: variables.scheduledAt ? 'scheduled' : 'draft',
    scheduledAt: variables.scheduledAt ?? null,
    endTime: resolveOptimisticVisitEndTime(
      variables.scheduledAt,
      variables.endTime
    ),
    patientArrivedAt: null,
    completedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: resolveOptimisticDentistName(queryClient, variables.dentistId),
    toothTreatments: [],
    stockItems: [],
    invoiceId: null,
    invoiceStatus: null,
    invoicePaidAmount: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function matchesVisitFilters(
  visit: VisitResponse,
  params: GetVisitsQueryParams | undefined
): boolean {
  if (!params) {
    return true;
  }

  if (params.page && params.page > 1) {
    return false;
  }

  if (params.patientId && params.patientId !== visit.patientId) {
    return false;
  }

  if (params.dentistId && params.dentistId !== visit.dentistId) {
    return false;
  }

  if (params.status && params.status !== visit.status) {
    return false;
  }

  if (params.excludeFinished && FINISHED_VISIT_STATUSES.has(visit.status)) {
    return false;
  }

  if (params.invoiceStatus && params.invoiceStatus !== visit.invoiceStatus) {
    return false;
  }

  if (params.unpaidOnly && visit.invoiceStatus === 'cancelled') {
    return false;
  }

  const scheduledAt = visit.scheduledAt;

  if (params.date) {
    if (!scheduledAt) {
      return false;
    }

    if (scheduledAt.slice(0, 10) !== params.date) {
      return false;
    }
  }

  if (params.start && params.end) {
    if (!scheduledAt) {
      return false;
    }

    const scheduledAtMs = new Date(scheduledAt).getTime();
    const startMs = new Date(params.start).getTime();
    const endMs = new Date(params.end).getTime();

    if (
      Number.isNaN(scheduledAtMs) ||
      Number.isNaN(startMs) ||
      Number.isNaN(endMs)
    ) {
      return false;
    }

    if (scheduledAtMs < startMs || scheduledAtMs > endMs) {
      return false;
    }
  }

  if (params.upcomingOnly) {
    if (!scheduledAt) {
      return false;
    }

    const scheduledAtMs = new Date(scheduledAt).getTime();
    if (Number.isNaN(scheduledAtMs) || scheduledAtMs <= Date.now()) {
      return false;
    }
  }

  return true;
}

function upsertVisitInList(
  old: VisitListResponse,
  visit: VisitResponse,
  params: GetVisitsQueryParams | undefined,
  options?: {
    replaceId?: string;
  }
): VisitListResponse {
  const candidateIds = new Set<string>(
    [visit.id, options?.replaceId].filter((id): id is string => Boolean(id))
  );
  const existingIndexes = old.data.flatMap((item, index) =>
    candidateIds.has(item.id) ? [index] : []
  );
  const hasExisting = existingIndexes.length > 0;
  const matches = matchesVisitFilters(visit, params);

  if (!matches) {
    if (!hasExisting) {
      return old;
    }

    return {
      ...old,
      data: old.data.filter((item) => !candidateIds.has(item.id))
    };
  }

  if (!hasExisting) {
    return {
      ...old,
      data: [visit, ...old.data]
    };
  }

  const insertionIndex = existingIndexes[0] ?? 0;
  const nextData = old.data.filter((item) => !candidateIds.has(item.id));
  nextData.splice(Math.min(insertionIndex, nextData.length), 0, visit);

  return {
    ...old,
    data: nextData
  };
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
  const optimisticVisit = buildOptimisticVisit(queryClient, variables);

  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) {
        return old;
      }

      return upsertVisitInList(old, optimisticVisit, params);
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
  await Promise.all([
    queryClient.cancelQueries({ queryKey: keys.lists(), exact: false }),
    queryClient.cancelQueries({ queryKey: keys.detail(variables.visitId) })
  ]);

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();
  const previousVisitDetail = queryClient.getQueryData<VisitResponse>(
    keys.detail(variables.visitId)
  );

  const existingVisit = findVisitInCachedLists(
    previousVisitLists,
    variables.visitId
  );

  const optimisticPatch: UpdateVisitRequest = {
    ...variables.body,
    ...(variables.body.patientArrivedAt ? { lateByMinutes: null } : {})
  };

  const optimisticVisit = existingVisit
    ? {
        ...existingVisit,
        ...optimisticPatch,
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
              ...optimisticPatch,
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
      ...optimisticPatch,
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

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousVisitDetail
  };
}

export async function onMutateDeleteVisit(
  queryClient: QueryClient,
  variables: { visitId: string; patientId: string }
): Promise<VisitOptimisticContext> {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: keys.lists(), exact: false }),
    queryClient.cancelQueries({ queryKey: keys.detail(variables.visitId) })
  ]);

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
    await Promise.all([
      queryClient.cancelQueries({
        queryKey: invoicesKeys.lists(),
        exact: false
      }),
      queryClient.cancelQueries({
        queryKey: invoicesKeys.detail(relatedInvoiceId)
      })
    ]);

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

function buildVisitMapForPatient(
  previousVisitLists: Map<string, VisitListResponse>,
  patientId: string
): Map<string, VisitResponse> {
  const map = new Map<string, VisitResponse>();
  for (const listData of previousVisitLists.values()) {
    for (const v of listData.data) {
      if (v.patientId === patientId) {
        map.set(v.id, v);
      }
    }
  }

  return map;
}

function resolveVisitBranchIdForBatchSync(
  visitId: string,
  operations: BatchSyncOperations,
  visitMap: Map<string, VisitResponse>
): string | null {
  const match = /^__temp_(\d+)__$/.exec(visitId);
  if (match) {
    const idx = Number.parseInt(match[1] ?? '', 10);
    const cv = operations.createVisits?.[idx];

    return cv?.branchId ?? null;
  }

  return visitMap.get(visitId)?.branchId ?? null;
}

function findVisitStockItemInSnapshot(
  visitMap: Map<string, VisitResponse>,
  visitStockRowId: string
): { visit: VisitResponse; stockItem: VisitStockItemResponse } | null {
  for (const visit of visitMap.values()) {
    const stockItem = visit.stockItems?.find((s) => s.id === visitStockRowId);
    if (stockItem) {
      return { visit, stockItem };
    }
  }

  return null;
}

function getBranchQuantityFromStockCaches(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string
): number | undefined {
  const detail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  const fromDetail = detail?.branchStocks?.find(
    (b) => b.branchId === branchId
  )?.quantity;
  if (fromDetail !== undefined) {
    return fromDetail;
  }

  const listQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  for (const [queryKey, listData] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | { branchId?: string }
      | undefined;
    if (params?.branchId !== branchId) continue;
    const item = listData?.data.find((i) => i.id === stockItemId);
    if (item?.quantity !== undefined) {
      return item.quantity;
    }
  }

  const infiniteQueries = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  for (const [queryKey, infData] of infiniteQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | { branchId?: string }
      | undefined;
    if (params?.branchId !== branchId) continue;
    for (const page of infData?.pages ?? []) {
      const item = page.data.find((i) => i.id === stockItemId);
      if (item?.quantity !== undefined) {
        return item.quantity;
      }
    }
  }

  return undefined;
}

function applyBatchSyncStockOverviewOptimistic(
  queryClient: QueryClient,
  variables: BatchSyncRequest,
  previousVisitLists: Map<string, VisitListResponse>
): void {
  const ops = variables.operations;
  const visitMap = buildVisitMapForPatient(
    previousVisitLists,
    variables.patientId
  );

  const deltasByStock = new Map<string, Map<string, number>>();

  const addDelta = (stockItemId: string, branchId: string, delta: number) => {
    let inner = deltasByStock.get(stockItemId);
    if (!inner) {
      inner = new Map();
      deltasByStock.set(stockItemId, inner);
    }
    inner.set(branchId, (inner.get(branchId) ?? 0) + delta);
  };

  for (const row of ops.addStockItems ?? []) {
    const branchId = resolveVisitBranchIdForBatchSync(
      row.visitId,
      ops,
      visitMap
    );
    if (!branchId) continue;
    addDelta(row.stockItemId, branchId, -row.quantity);
  }

  for (const id of ops.removeStockItemIds ?? []) {
    const found = findVisitStockItemInSnapshot(visitMap, id);
    if (!found) continue;
    addDelta(
      found.stockItem.stockItemId,
      found.visit.branchId,
      found.stockItem.quantity
    );
  }

  for (const u of ops.updateStockItems ?? []) {
    const found = findVisitStockItemInSnapshot(visitMap, u.id);
    if (!found) continue;
    addDelta(
      found.stockItem.stockItemId,
      found.visit.branchId,
      found.stockItem.quantity - u.quantity
    );
  }

  for (const [stockItemId, branchMap] of deltasByStock) {
    for (const [branchId, delta] of branchMap) {
      const oldBranchQty = getBranchQuantityFromStockCaches(
        queryClient,
        stockItemId,
        branchId
      );
      if (oldBranchQty === undefined) continue;
      const newBranchQty = oldBranchQty + delta;
      applyOptimisticBranchStockQuantityToOverview(
        queryClient,
        stockItemId,
        branchId,
        newBranchQty
      );
      applyBranchStockQuantityToStockCaches(
        queryClient,
        stockItemId,
        branchId,
        newBranchQty
      );
    }
  }
}

interface DeletedVisitRevenueImpact {
  revenueReduction: number;
  paidAmountByDentist: Map<
    string,
    { paidAmount: number; commissionRate: number }
  >;
}

function calculateDeletedVisitRevenueImpact(
  queryClient: QueryClient,
  previousVisitLists: Map<string, VisitListResponse>,
  patientId: string,
  deleteVisitIds: string[] | undefined,
  dentistContext: BatchSyncDentistContext | null
): DeletedVisitRevenueImpact {
  const impact: DeletedVisitRevenueImpact = {
    revenueReduction: 0,
    paidAmountByDentist: new Map()
  };

  if (!deleteVisitIds || deleteVisitIds.length === 0) {
    return impact;
  }

  const visitMap = buildVisitMapForPatient(previousVisitLists, patientId);
  const viewerDentist = resolveViewerDentistContext(
    queryClient,
    dentistContext
      ? {
          myDentistId: dentistContext.myDentistId,
          commissionRate: dentistContext.commissionRate
        }
      : null
  );

  for (const visitId of deleteVisitIds) {
    const visit = visitMap.get(visitId);
    if (!visit) {
      continue;
    }

    const paidAmount = parseNumeric(visit.invoicePaidAmount ?? 0);
    if (paidAmount <= 0) {
      continue;
    }

    if (viewerDentist?.myDentistId === visit.dentistId) {
      impact.revenueReduction += calculateCommissionShare(
        paidAmount,
        viewerDentist.commissionRate
      );
    }

    const commissionRate = resolveDentistCommissionRate(
      queryClient,
      visit.dentistId,
      viewerDentist?.myDentistId === visit.dentistId
        ? viewerDentist.commissionRate
        : undefined
    );

    if (commissionRate === null) {
      continue;
    }

    const current = impact.paidAmountByDentist.get(visit.dentistId);
    impact.paidAmountByDentist.set(visit.dentistId, {
      paidAmount: (current?.paidAmount ?? 0) + paidAmount,
      commissionRate
    });
  }

  return impact;
}

function calculateRemovedTreatmentRevenueImpact(
  queryClient: QueryClient,
  previousVisitLists: Map<string, VisitListResponse>,
  patientId: string,
  removeTreatmentIds: string[] | undefined,
  deleteVisitIds: string[] | undefined,
  dentistContext: BatchSyncDentistContext | null
): DeletedVisitRevenueImpact {
  const impact: DeletedVisitRevenueImpact = {
    revenueReduction: 0,
    paidAmountByDentist: new Map()
  };

  if (!removeTreatmentIds || removeTreatmentIds.length === 0) {
    return impact;
  }

  const visitMap = buildVisitMapForPatient(previousVisitLists, patientId);
  const deletedVisitIdSet = new Set(deleteVisitIds ?? []);
  const removedAmountByVisitId = new Map<string, number>();
  const viewerDentist = resolveViewerDentistContext(
    queryClient,
    dentistContext
      ? {
          myDentistId: dentistContext.myDentistId,
          commissionRate: dentistContext.commissionRate
        }
      : null
  );

  for (const treatmentId of removeTreatmentIds) {
    for (const [, visit] of visitMap) {
      const treatment = visit.toothTreatments.find(
        (item) => item.id === treatmentId
      );
      if (!treatment) {
        continue;
      }

      removedAmountByVisitId.set(
        visit.id,
        (removedAmountByVisitId.get(visit.id) ?? 0) +
          parseNumeric(treatment.effectivePrice)
      );
      break;
    }
  }

  for (const [visitId, removedAmount] of removedAmountByVisitId) {
    if (deletedVisitIdSet.has(visitId) || removedAmount <= 0) {
      continue;
    }

    const visit = visitMap.get(visitId);
    if (!visit) {
      continue;
    }

    const paidAmount = parseNumeric(visit.invoicePaidAmount ?? 0);
    if (paidAmount <= 0) {
      continue;
    }

    const totalPrice = parseNumeric(visit.totalPrice);
    const outstandingAmount = Math.max(totalPrice - paidAmount, 0);
    const paidReduction = Math.min(
      paidAmount,
      Math.max(0, removedAmount - outstandingAmount)
    );

    if (paidReduction <= 0) {
      continue;
    }

    if (viewerDentist?.myDentistId === visit.dentistId) {
      impact.revenueReduction += calculateCommissionShare(
        paidReduction,
        viewerDentist.commissionRate
      );
    }

    const commissionRate = resolveDentistCommissionRate(
      queryClient,
      visit.dentistId,
      viewerDentist?.myDentistId === visit.dentistId
        ? viewerDentist.commissionRate
        : undefined
    );

    if (commissionRate === null) {
      continue;
    }

    const current = impact.paidAmountByDentist.get(visit.dentistId);
    impact.paidAmountByDentist.set(visit.dentistId, {
      paidAmount: (current?.paidAmount ?? 0) + paidReduction,
      commissionRate
    });
  }

  return impact;
}

interface DentistReassignmentImpact {
  revenueDelta: number;
  outstandingDelta: number;
  paymentsCountDelta: number;
  outstandingCountDelta: number;
  cashFlowEntries: Array<{
    receivedAtIso?: string;
    incomeDelta: number;
  }>;
}

function getCachedInvoicePayments(
  queryClient: QueryClient,
  invoiceId: string
): InvoicePayment[] {
  const detail = queryClient.getQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId)
  );
  if (Array.isArray(detail?.payments) && detail.payments.length > 0) {
    return detail.payments;
  }

  const invoiceLists = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  for (const [, listData] of invoiceLists) {
    const invoice = listData?.data.find((item) => item.id === invoiceId);
    if (Array.isArray(invoice?.payments) && invoice.payments.length > 0) {
      return invoice.payments as InvoicePayment[];
    }
  }

  return [];
}

async function applyBatchSyncDentistPatientCountAdjustments(
  queryClient: QueryClient,
  previousVisitLists: Map<string, VisitListResponse>,
  patientId: string,
  operations: BatchSyncOperations,
  previousDentistPatientCounts: Map<string, number | undefined>
): Promise<void> {
  const dentistAdjustments = new Map<string, number>();
  const addAdjustment = (
    dentistId: string | null | undefined,
    delta: number
  ) => {
    if (!dentistId || delta === 0) {
      return;
    }

    dentistAdjustments.set(
      dentistId,
      (dentistAdjustments.get(dentistId) ?? 0) + delta
    );
  };
  const visitMap = buildVisitMapForPatient(previousVisitLists, patientId);

  for (const createVisit of operations.createVisits ?? []) {
    addAdjustment(createVisit.dentistId, 1);
  }

  for (const updateVisit of operations.updateVisits ?? []) {
    const previousVisit = visitMap.get(updateVisit.visitId);
    const nextDentistId = updateVisit.body.dentistId;
    if (
      !previousVisit ||
      !nextDentistId ||
      previousVisit.dentistId === nextDentistId
    ) {
      continue;
    }

    addAdjustment(previousVisit.dentistId, -1);
    addAdjustment(nextDentistId, 1);
  }

  for (const visitId of operations.deleteVisitIds ?? []) {
    addAdjustment(visitMap.get(visitId)?.dentistId, -1);
  }

  if (dentistAdjustments.size === 0) {
    return;
  }

  await Promise.all(
    [...dentistAdjustments.keys()].map((dentistId) =>
      queryClient.cancelQueries({
        queryKey: dashboardKeys.dentistPatients(dentistId)
      })
    )
  );

  for (const [dentistId, delta] of dentistAdjustments) {
    const previousCount = optimisticallyAdjustDentistPatientCount(
      queryClient,
      dentistId,
      delta
    );
    previousDentistPatientCounts.set(dentistId, previousCount);
  }
}

function calculateDentistReassignmentImpact(
  queryClient: QueryClient,
  previousVisitLists: Map<string, VisitListResponse>,
  patientId: string,
  updateVisits: BatchSyncOperations['updateVisits'],
  dentistContext: BatchSyncDentistContext | null
): DentistReassignmentImpact {
  const impact: DentistReassignmentImpact = {
    revenueDelta: 0,
    outstandingDelta: 0,
    paymentsCountDelta: 0,
    outstandingCountDelta: 0,
    cashFlowEntries: []
  };

  if (!dentistContext?.myDentistId || !updateVisits?.length) {
    return impact;
  }

  const visitMap = buildVisitMapForPatient(previousVisitLists, patientId);
  const viewerDentistId = dentistContext.myDentistId;
  const viewerCommissionRate = dentistContext.commissionRate;

  for (const updateVisit of updateVisits) {
    const nextDentistId = updateVisit.body.dentistId;
    if (!nextDentistId) {
      continue;
    }

    const previousVisit = visitMap.get(updateVisit.visitId);
    if (!previousVisit || previousVisit.dentistId === nextDentistId) {
      continue;
    }

    const viewerLosesVisit = previousVisit.dentistId === viewerDentistId;
    const viewerGainsVisit = nextDentistId === viewerDentistId;
    if (!viewerLosesVisit && !viewerGainsVisit) {
      continue;
    }

    const direction = viewerGainsVisit ? 1 : -1;
    const paidAmount = parseNumeric(previousVisit.invoicePaidAmount ?? 0);
    const outstandingAmount = Math.max(
      0,
      parseNumeric(previousVisit.totalPrice) - paidAmount
    );

    if (paidAmount > 0) {
      impact.revenueDelta +=
        direction * calculateCommissionShare(paidAmount, viewerCommissionRate);

      const payments = previousVisit.invoiceId
        ? getCachedInvoicePayments(queryClient, previousVisit.invoiceId)
        : [];
      if (payments.length > 0) {
        impact.paymentsCountDelta += direction * payments.length;
        for (const payment of payments) {
          const paymentAmount = parseNumeric(payment.amount);
          if (paymentAmount <= 0) {
            continue;
          }

          impact.cashFlowEntries.push({
            receivedAtIso: payment.receivedAt,
            incomeDelta:
              direction *
              calculateCommissionShare(paymentAmount, viewerCommissionRate)
          });
        }
      } else {
        impact.paymentsCountDelta += direction;
        impact.cashFlowEntries.push({
          incomeDelta:
            direction *
            calculateCommissionShare(paidAmount, viewerCommissionRate)
        });
      }
    }

    if (outstandingAmount > 0) {
      impact.outstandingDelta +=
        direction *
        calculateCommissionShare(outstandingAmount, viewerCommissionRate);
      impact.outstandingCountDelta += direction;
    }
  }

  return impact;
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
  let previousCashFlowWeekly: CashFlowResponse | undefined;
  let previousCashFlowMonthly: CashFlowResponse | undefined;
  let previousPatientLists:
    | [readonly unknown[], PatientListResponse | undefined][]
    | undefined;
  let previousBatchSyncPatientDetail: PatientResponse | undefined;
  let previousStockOverview: DashboardStockOverviewResponse | undefined;
  let previousTreasury: TreasuryOptimisticContext | undefined;

  const ops = variables.operations;
  await applyBatchSyncDentistPatientCountAdjustments(
    queryClient,
    previousVisitLists,
    variables.patientId,
    ops,
    previousDentistPatientCounts
  );
  const hasStockOps =
    (ops.addStockItems && ops.addStockItems.length > 0) ||
    (ops.removeStockItemIds && ops.removeStockItemIds.length > 0) ||
    (ops.updateStockItems && ops.updateStockItems.length > 0);

  if (hasStockOps) {
    await queryClient.cancelQueries({
      queryKey: dashboardKeys.stockOverview()
    });
    previousStockOverview =
      queryClient.getQueryData<DashboardStockOverviewResponse>(
        dashboardKeys.stockOverview()
      );
    applyBatchSyncStockOverviewOptimistic(
      queryClient,
      variables,
      previousVisitLists
    );
  }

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
    const preAppliedPatientPriceDelta =
      variables.preAppliedPatientPriceDelta ?? 0;
    const patientInvoicePriceDelta = priceDelta - preAppliedPatientPriceDelta;
    const deletedVisitRevenueImpact = calculateDeletedVisitRevenueImpact(
      queryClient,
      previousVisitLists,
      variables.patientId,
      ops.deleteVisitIds,
      dentistContext
    );
    const removedTreatmentRevenueImpact =
      calculateRemovedTreatmentRevenueImpact(
        queryClient,
        previousVisitLists,
        variables.patientId,
        ops.removeTreatmentIds,
        ops.deleteVisitIds,
        dentistContext
      );
    const totalRevenueReduction =
      deletedVisitRevenueImpact.revenueReduction +
      removedTreatmentRevenueImpact.revenueReduction;
    const dentistReassignmentImpact = calculateDentistReassignmentImpact(
      queryClient,
      previousVisitLists,
      variables.patientId,
      ops.updateVisits,
      dentistContext
    );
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
    }

    if (
      dentistReassignmentImpact.revenueDelta !== 0 ||
      dentistReassignmentImpact.outstandingDelta !== 0 ||
      dentistReassignmentImpact.outstandingCountDelta !== 0 ||
      dentistReassignmentImpact.paymentsCountDelta !== 0
    ) {
      if (!previousDashboardStats) {
        previousDashboardStats =
          await optimisticallyReduceRevenueAndOutstanding(
            queryClient,
            0,
            0,
            0,
            0
          );
      }

      if (!previousSalesStats) {
        previousSalesStats = await optimisticallyReduceSalesStats(
          queryClient,
          0,
          0,
          0
        );
      }

      queryClient.setQueryData<DashboardStatsResponse>(
        dashboardKeys.stats(),
        (old) => {
          if (!old) {
            return old;
          }

          return {
            ...old,
            revenue: {
              ...old.revenue,
              total: Math.max(
                0,
                parseNumeric(old.revenue.total) +
                  dentistReassignmentImpact.revenueDelta
              ).toFixed(2),
              paymentsCount: Math.max(
                0,
                old.revenue.paymentsCount +
                  dentistReassignmentImpact.paymentsCountDelta
              )
            },
            outstandingInvoices: {
              ...old.outstandingInvoices,
              total: Math.max(
                0,
                parseNumeric(old.outstandingInvoices.total) +
                  dentistReassignmentImpact.outstandingDelta
              ).toFixed(2),
              count: Math.max(
                0,
                old.outstandingInvoices.count +
                  dentistReassignmentImpact.outstandingCountDelta
              )
            }
          };
        }
      );

      queryClient.setQueryData<SalesStatsResponse>(
        dashboardKeys.salesStats(),
        (old) => {
          if (!old) {
            return old;
          }

          return {
            ...old,
            totalSales: Math.max(
              0,
              parseNumeric(old.totalSales) +
                dentistReassignmentImpact.revenueDelta
            ).toFixed(2),
            totalPayments: Math.max(
              0,
              old.totalPayments + dentistReassignmentImpact.paymentsCountDelta
            ),
            totalUnpaid: Math.max(
              0,
              parseNumeric(old.totalUnpaid) +
                dentistReassignmentImpact.outstandingDelta
            ).toFixed(2)
          };
        }
      );
    }

    if (dentistReassignmentImpact.cashFlowEntries.length > 0) {
      const cashFlowContext = await optimisticallyAdjustCashFlowIncomeEntries(
        queryClient,
        dentistReassignmentImpact.cashFlowEntries
      );
      previousCashFlowWeekly = cashFlowContext.previousWeekly;
      previousCashFlowMonthly = cashFlowContext.previousMonthly;
    }

    if (patientInvoicePriceDelta !== 0) {
      const patientListsResult = await optimisticallyAdjustPatientTotalUnpaid(
        queryClient,
        variables.patientId,
        patientInvoicePriceDelta
      );
      previousPatientLists = patientListsResult.previousPatientLists;
      previousBatchSyncPatientDetail = patientListsResult.previousPatientDetail;
    }

    if (totalRevenueReduction > 0) {
      if (!previousDashboardStats) {
        previousDashboardStats =
          await optimisticallyReduceRevenueAndOutstanding(
            queryClient,
            0,
            0,
            0,
            0
          );
      }

      if (!previousSalesStats) {
        previousSalesStats = await optimisticallyReduceSalesStats(
          queryClient,
          0,
          0,
          0
        );
      }

      queryClient.setQueryData<DashboardStatsResponse>(
        dashboardKeys.stats(),
        (old) => {
          if (!old) {
            return old;
          }

          return {
            ...old,
            revenue: {
              ...old.revenue,
              total: Math.max(
                0,
                parseNumeric(old.revenue.total) - totalRevenueReduction
              ).toFixed(2)
            }
          };
        }
      );

      queryClient.setQueryData<SalesStatsResponse>(
        dashboardKeys.salesStats(),
        (old) => {
          if (!old) {
            return old;
          }

          return {
            ...old,
            totalSales: Math.max(
              0,
              parseNumeric(old.totalSales) - totalRevenueReduction
            ).toFixed(2)
          };
        }
      );
    }

    const paidAmountReductionByDentist = new Map(
      deletedVisitRevenueImpact.paidAmountByDentist
    );
    for (const [
      dentistId,
      reduction
    ] of removedTreatmentRevenueImpact.paidAmountByDentist) {
      const current = paidAmountReductionByDentist.get(dentistId);
      paidAmountReductionByDentist.set(dentistId, {
        paidAmount: (current?.paidAmount ?? 0) + reduction.paidAmount,
        commissionRate: reduction.commissionRate
      });
    }

    if (paidAmountReductionByDentist.size > 0) {
      previousTreasury = saveTreasuryQueries(queryClient);

      for (const [, reduction] of paidAmountReductionByDentist) {
        optimisticallyReduceTreasuryTotals(
          queryClient,
          reduction.paidAmount,
          reduction.commissionRate
        );
      }
    }
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousDashboardStats,
    previousSalesStats,
    previousCashFlowWeekly,
    previousCashFlowMonthly,
    previousPatientLists,
    previousBatchSyncPatientDetail,
    previousStockOverview,
    previousTreasury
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

  if (variables.operations.deleteVisitIds) {
    const visitMap = buildVisitMapForPatient(
      previousVisitLists,
      variables.patientId
    );

    for (const visitId of variables.operations.deleteVisitIds) {
      const visit = visitMap.get(visitId);
      if (!visit) {
        continue;
      }

      delta -= parseNumeric(visit.totalPrice);
    }
  }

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

  if (BALANCE_SYSTEM_ENABLED) {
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
  } else {
    if (delta > 0) {
      nextUnpaid += delta;
    } else if (delta < 0) {
      const reduction = Math.abs(delta);
      const reducedFromUnpaid = Math.min(nextUnpaid, reduction);
      nextUnpaid -= reducedFromUnpaid;
      const remainingReduction = reduction - reducedFromUnpaid;
      if (remainingReduction > 0) {
        nextPaid -= Math.min(nextPaid, remainingReduction);
      }
    }
  }

  return {
    totalUnpaid: Math.max(0, nextUnpaid),
    totalPaid: Math.max(0, nextPaid),
    availableBalance: BALANCE_SYSTEM_ENABLED
      ? Math.max(0, nextAvailableBalance)
      : current.availableBalance
  };
}

export async function optimisticallyAdjustPatientTotalUnpaid(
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
  _patientId: string | undefined,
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
  restoreCashFlowIncome(
    queryClient,
    context.previousCashFlowWeekly,
    context.previousCashFlowMonthly
  );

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

  if (context.previousStockOverview !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.stockOverview(),
      context.previousStockOverview
    );
  }

  restoreTreasuryQueries(queryClient, context.previousTreasury);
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
  _patientId: string
): void {
  queryClient.setQueryData<VisitResponse>(keys.detail(data.id), data);
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) {
        return old;
      }

      return upsertVisitInList(old, data, params, {
        replaceId: tempVisitId
      });
    });
  }
}

export function onSettledVisit(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string,
  _error?: Error | null,
  _forceInvalidate?: boolean,
  _skipVisitListsInvalidateOnSuccess?: boolean
): void {
  const invalidateVisitLists =
    Boolean(_error) ||
    Boolean(_forceInvalidate) ||
    !_skipVisitListsInvalidateOnSuccess;

  const isLightDeleteSettled =
    _skipVisitListsInvalidateOnSuccess === true && !_error && !_forceInvalidate;

  const broadSideRefetchType = isLightDeleteSettled ? 'inactive' : 'active';

  if (invalidateVisitLists) {
    queryClient.invalidateQueries({ queryKey: keys.lists() });
  }

  if (visitId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
  }

  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });
  queryClient.invalidateQueries({
    queryKey: keys.punctualityByPatient(patientId)
  });

  queryClient.invalidateQueries({
    queryKey: dashboardKeys.stats(),
    refetchType: broadSideRefetchType
  });
  queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments(),
    refetchType: broadSideRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats'],
    refetchType: broadSideRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'dentist-patients'],
    refetchType: broadSideRefetchType
  });
}

export function onSettledSyncVisitInvoices(
  queryClient: QueryClient,
  patientId: string
): void {
  onSettledVisit(queryClient, patientId, undefined, undefined, true);
  invalidateSalesRelatedStats(queryClient);
  invalidateTreasuryQueries(queryClient);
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
  queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
  if (visitId) {
    invalidateVisitDetail(queryClient, visitId);
  }
  if (patientId) {
    invalidateToothHistory(queryClient, patientId);
  }
  invalidateVisitRelatedDashboard(queryClient);
}

export const invalidateVisitsAndHistory = invalidateVisitDomain;
