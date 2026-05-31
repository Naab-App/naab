import { api as convexApi } from '@/lib/convex/api';
import type {
  DashboardTodayVisit,
  DashboardTodayVisitsResponse,
  GetDashboardTodayVisitsQueryParams
} from '@/lib/convex/data/dashboard/types';
import {
  applyOptimisticVisitDeleteBilling,
  collectBillingSnapshotsForVisit,
  createOptimisticInvoiceId,
  isOptimisticInvoiceId,
  mergeVisitWithCachedInvoiceLink,
  removeInvoiceFromCache,
  resolvePlanInvoiceFieldsForVisit,
  syncCrossEntityBillingFromVisits,
  takeCrossEntityBillingCacheSnapshots,
  upsertOptimisticInvoiceCachesForVisit
} from '@/lib/convex/data/invoices/optimistics';
import {
  type StatOptimisticSnapshot,
  applyStatImpacts,
  buildPopularTreatmentImpacts,
  buildVisitMyPatientImpacts,
  mergeStatSnapshotIntoRollback
} from '@/lib/convex/data/statistics/optimistics';
import {
  removeVisitFromTreatmentPlanCache,
  syncTreatmentPlansForVisit
} from '@/lib/convex/data/treatment-plans/optimistics';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import type {
  BatchSyncOperations,
  CreateVisitRequest,
  GetVisitsQueryParams,
  ToothHistoryResponse,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse
} from '@/lib/convex/data/visits/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  isOptimisticId,
  restoreQueryCacheSnapshots,
  setQueryDataWithOptimisticRollback
} from '@/lib/convex/optimistics';
import { mapLegacyInvoiceStatus } from '@naab/shared/billing';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const CONVEX_QUERY = 'convexQuery';
const VISIT_LIST_QUERY_NAME = getFunctionName(convexApi.visits.listDetailed);
const DASHBOARD_TODAY_VISITS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getTodayVisits
);
const FINISHED_VISIT_STATUSES = new Set(['completed', 'cancelled', 'no_show']);
const VISIT_STATUS_ORDER = new Map([
  ['draft', 0],
  ['scheduled', 1],
  ['completed', 2],
  ['cancelled', 3],
  ['no_show', 4]
]);

type VisitListQueryKey = readonly [
  typeof CONVEX_QUERY,
  string,
  GetVisitsQueryParams
];
type DashboardTodayVisitsQueryKey = readonly [
  typeof CONVEX_QUERY,
  string,
  GetDashboardTodayVisitsQueryParams
];

interface DashboardTodayVisitCacheSnapshot {
  queryKey: DashboardTodayVisitsQueryKey;
  visit: DashboardTodayVisit;
  index: number;
}

interface OptimisticVisitUpdateSnapshot {
  rollback: () => void;
}

function parseNumericAmount(
  value: number | string | null | undefined
): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : null;
}

function applyVisitPatch(
  current: VisitResponse,
  body: UpdateVisitRequest
): VisitResponse {
  const next: VisitResponse = { ...current };

  if (body.title !== undefined) {
    next.title = body.title;
  }
  if (body.notes !== undefined) {
    next.notes = body.notes;
  }
  if (body.dentistId !== undefined) {
    next.dentistId = body.dentistId;
  }
  if (body.branchId !== undefined) {
    next.branchId = body.branchId;
  }
  if (body.status !== undefined) {
    next.status = body.status;
  }
  if (body.scheduledAt !== undefined) {
    next.scheduledAt = body.scheduledAt;
  }
  if (body.endTime !== undefined) {
    next.endTime = body.endTime;
  }
  if (body.patientArrived !== undefined) {
    next.patientArrived = body.patientArrived;
  } else if (body.patientArrivedAt !== undefined) {
    next.patientArrived = body.patientArrivedAt !== null;
  }
  if (body.treatmentPriceOverrides !== undefined) {
    next.treatmentPriceOverrides = body.treatmentPriceOverrides;
  }

  const totalAmount = parseNumericAmount(next.totalPrice) ?? 0;
  const paidAmount = parseNumericAmount(next.invoicePaidAmount ?? 0) ?? 0;
  if (next.invoiceId) {
    next.invoiceStatus =
      mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? next.invoiceStatus;
  }

  next.updatedAt = new Date().toISOString();

  return next;
}

function applyVisitUpdateToDashboardRow<T extends DashboardTodayVisit>(
  row: T,
  visit: VisitResponse
): T {
  if (row.id !== visit.id) {
    return row;
  }

  const scheduledAt = visit.scheduledAt
    ? Date.parse(visit.scheduledAt)
    : row.scheduledAt;
  const endTime = visit.endTime ? Date.parse(visit.endTime) : row.endTime;
  const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;

  return {
    ...row,
    patientId: visit.patientId,
    patientName: visit.patientName,
    dentistId: visit.dentistId,
    dentistName: visit.dentistName ?? row.dentistName,
    branchId: visit.branchId,
    organizationId: visit.organizationId,
    treatmentPlanId: visit.treatmentPlanId,
    title: visit.title,
    notes: visit.notes,
    status: visit.status,
    scheduledAt,
    endTime,
    patientArrived,
    totalPrice: visit.totalPrice,
    invoiceId: visit.invoiceId,
    invoiceStatus: visit.invoiceStatus,
    invoicePaidAmount: visit.invoicePaidAmount
  };
}

function computeDayBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number | undefined
): { startMs: number; endMs: number } {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const localNow = referenceTimestamp - offsetMinutes * 60 * 1000;
  const local = new Date(localNow);
  local.setUTCHours(0, 0, 0, 0);
  const startLocalMs = local.getTime();
  const startMs = startLocalMs + offsetMinutes * 60 * 1000;
  const endMs = startMs + 24 * 60 * 60 * 1000;

  return { startMs, endMs };
}

function matchesDashboardTodayVisitsQuery(
  visit: VisitResponse,
  args: GetDashboardTodayVisitsQueryParams,
  currentTimestampMs = Date.now()
): boolean {
  if (FINISHED_VISIT_STATUSES.has(visit.status)) {
    return false;
  }

  const scheduledMs = parseTimestamp(visit.scheduledAt);
  if (scheduledMs === null) {
    return false;
  }

  const referenceTimestamp = args.referenceTimestamp ?? currentTimestampMs;
  const currentTimestamp = args.currentTimestamp ?? currentTimestampMs;
  const { startMs, endMs } = computeDayBoundsMs(
    referenceTimestamp,
    args.timezoneOffsetMinutes
  );
  const queryStartMs = Math.max(startMs, currentTimestamp);

  if (queryStartMs >= endMs) {
    return false;
  }
  if (scheduledMs < queryStartMs || scheduledMs >= endMs) {
    return false;
  }
  if (scheduledMs <= currentTimestamp) {
    return false;
  }

  return true;
}

function visitResponseToDashboardTodayVisit(
  visit: VisitResponse
): DashboardTodayVisit {
  const scheduledAt = parseTimestamp(visit.scheduledAt) ?? 0;
  const endTime = parseTimestamp(visit.endTime);
  const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;

  return {
    id: visit.id,
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    branchId: visit.branchId,
    organizationId: visit.organizationId,
    treatmentPlanId: visit.treatmentPlanId ?? null,
    patientName: visit.patientName,
    dentistName: visit.dentistName ?? '',
    status: visit.status,
    scheduledAt,
    endTime,
    patientArrived,
    patientArrivedAt: parseTimestamp(visit.patientArrivedAt),
    title: visit.title,
    notes: visit.notes,
    totalPrice: visit.totalPrice,
    invoiceId: visit.invoiceId,
    invoiceStatus: visit.invoiceStatus,
    invoicePaidAmount: visit.invoicePaidAmount
  } as DashboardTodayVisit;
}

function sortDashboardTodayVisits(
  visits: DashboardTodayVisitsResponse
): DashboardTodayVisitsResponse {
  return [...visits].sort(
    (left, right) => left.scheduledAt - right.scheduledAt
  );
}

function mergeVisitIntoDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  visit: VisitResponse,
  args: GetDashboardTodayVisitsQueryParams
): DashboardTodayVisitsResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.findIndex((row) => row.id === visit.id);
  const shouldInclude = matchesDashboardTodayVisitsQuery(visit, args);

  if (!shouldInclude) {
    if (existingIndex === -1) {
      return previous;
    }

    return previous.filter((item) => item.id !== visit.id);
  }

  if (existingIndex === -1) {
    return sortDashboardTodayVisits([
      ...previous,
      visitResponseToDashboardTodayVisit(visit)
    ]);
  }

  const next = previous.map((row) =>
    row.id === visit.id ? applyVisitUpdateToDashboardRow(row, visit) : row
  );

  return sortDashboardTodayVisits(next);
}

function syncVisitResponseToCacheWithRollbacks(
  queryClient: QueryClient,
  visit: VisitResponse,
  rollbacks: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getVisitDetailQueryKey(visit.id);
  if (detailQueryKey) {
    setQueryDataWithOptimisticRollback<VisitResponse>(
      queryClient,
      rollbacks,
      detailQueryKey,
      () => visit
    );
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;

    if (!isVisitListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];

    setQueryDataWithOptimisticRollback<VisitListResponse>(
      queryClient,
      rollbacks,
      queryKey,
      (previous) => mergeVisitIntoList(previous, visit, args)
    );
  }

  const dashboardQueries = queryClient.getQueryCache().findAll({
    predicate: (query) => isDashboardTodayVisitsQueryKey(query.queryKey)
  });

  for (const query of dashboardQueries) {
    const queryKey = query.queryKey;

    if (!isDashboardTodayVisitsQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];

    setQueryDataWithOptimisticRollback<DashboardTodayVisitsResponse>(
      queryClient,
      rollbacks,
      queryKey,
      (previous) => mergeVisitIntoDashboardTodayVisits(previous, visit, args)
    );
  }
}

function createNoopVisitUpdateSnapshot(): OptimisticVisitUpdateSnapshot {
  return {
    rollback: () => undefined
  };
}

function mergeBillingRollbackWithStats(
  billingRollback: () => void,
  statSnapshot: StatOptimisticSnapshot | null
): () => void {
  return statSnapshot
    ? mergeStatSnapshotIntoRollback(billingRollback, statSnapshot)
    : billingRollback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isVisitListQueryKey(
  queryKey: readonly unknown[]
): queryKey is VisitListQueryKey {
  return (
    queryKey[0] === CONVEX_QUERY &&
    queryKey[1] === VISIT_LIST_QUERY_NAME &&
    isRecord(queryKey[2])
  );
}

function isDashboardTodayVisitsQueryKey(
  queryKey: readonly unknown[]
): queryKey is DashboardTodayVisitsQueryKey {
  return (
    queryKey[0] === CONVEX_QUERY &&
    queryKey[1] === DASHBOARD_TODAY_VISITS_QUERY_NAME &&
    isRecord(queryKey[2])
  );
}

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const parsed = Date.parse(value);

  return Number.isFinite(parsed) ? parsed : null;
}

function getVisitTimestamp(visit: VisitResponse): number {
  return (
    parseTimestamp(visit.scheduledAt) ?? parseTimestamp(visit.createdAt) ?? 0
  );
}

function matchesDateFilter(timestamp: number, date: string | undefined) {
  if (!date) {
    return true;
  }

  return new Date(timestamp).toISOString().slice(0, 10) === date;
}

function matchesVisitListArgs(
  visit: VisitResponse,
  args: GetVisitsQueryParams
) {
  if (args.patientId && visit.patientId !== args.patientId) {
    return false;
  }
  if (args.dentistId && visit.dentistId !== args.dentistId) {
    return false;
  }
  if (args.status && visit.status !== args.status) {
    return false;
  }
  if (args.excludeFinished && FINISHED_VISIT_STATUSES.has(visit.status)) {
    return false;
  }

  const timestamp = getVisitTimestamp(visit);
  const startMs = parseTimestamp(args.start);
  const endMs = parseTimestamp(args.end);

  if (!matchesDateFilter(timestamp, args.date)) {
    return false;
  }
  if (startMs !== null && timestamp < startMs) {
    return false;
  }
  if (endMs !== null && timestamp > endMs) {
    return false;
  }
  if (args.upcomingOnly) {
    const scheduledAt = parseTimestamp(visit.scheduledAt);
    if (visit.status !== 'scheduled' || scheduledAt === null) {
      return false;
    }
    if (scheduledAt <= Date.now()) {
      return false;
    }
  }
  if (
    args.invoiceStatus &&
    (visit.invoiceStatus ?? null) !== args.invoiceStatus
  ) {
    return false;
  }
  if (args.unpaidOnly) {
    if (!visit.invoiceId) {
      return visit.totalPrice > 0;
    }

    return visit.invoiceStatus !== 'paid';
  }

  return true;
}

function compareVisitStatus(left: VisitResponse, right: VisitResponse) {
  return (
    (VISIT_STATUS_ORDER.get(left.status) ?? Number.MAX_SAFE_INTEGER) -
    (VISIT_STATUS_ORDER.get(right.status) ?? Number.MAX_SAFE_INTEGER)
  );
}

function sortVisitListData(
  data: VisitResponse[],
  args: GetVisitsQueryParams
): VisitResponse[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) => {
    const comparison =
      sortBy === 'status'
        ? compareVisitStatus(left, right)
        : getVisitSortTimestamp(left, sortBy) -
          getVisitSortTimestamp(right, sortBy);

    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

function getVisitSortTimestamp(
  visit: VisitResponse,
  sortBy: GetVisitsQueryParams['sortBy']
) {
  if (sortBy === 'scheduledAt') {
    return (
      parseTimestamp(visit.scheduledAt) ?? parseTimestamp(visit.createdAt) ?? 0
    );
  }

  return parseTimestamp(visit.createdAt) ?? 0;
}

function isExplicitlyPaged(args: GetVisitsQueryParams) {
  return args.page !== undefined || args.limit !== undefined;
}

function getVisitDetailQueryKey(visitId: string) {
  return isLikelyConvexDocumentId(visitId)
    ? visitQueries.detail(visitId).queryKey
    : null;
}

function canInsertMissingVisit(args: GetVisitsQueryParams) {
  return !isExplicitlyPaged(args) || (args.page ?? 1) <= 1;
}

function buildListMeta(
  previous: VisitListResponse['meta'],
  total: number,
  args: GetVisitsQueryParams
): VisitListResponse['meta'] {
  const page = previous.page;
  const limit = isExplicitlyPaged(args) ? previous.limit : Math.max(total, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
}

function mergeVisitIntoList(
  previous: VisitListResponse | undefined,
  visit: VisitResponse,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex((item) => item.id === visit.id);
  const shouldInclude = matchesVisitListArgs(visit, args);

  if (!shouldInclude) {
    if (existingIndex === -1) {
      return previous;
    }

    const data = previous.data.filter((item) => item.id !== visit.id);
    const total = Math.max(0, previous.meta.total - 1);

    return {
      data,
      meta: buildListMeta(previous.meta, total, args)
    };
  }

  if (existingIndex === -1 && !canInsertMissingVisit(args)) {
    return previous;
  }

  const mergedData =
    existingIndex === -1
      ? [...previous.data, visit]
      : previous.data.map((item) => (item.id === visit.id ? visit : item));
  let data = sortVisitListData(mergedData, args);
  const total =
    existingIndex === -1 ? previous.meta.total + 1 : previous.meta.total;

  if (isExplicitlyPaged(args) && data.length > previous.meta.limit) {
    data = data.slice(0, previous.meta.limit);
  }

  return {
    data,
    meta: buildListMeta(previous.meta, total, args)
  };
}

function removeVisitFromList(
  previous: VisitListResponse | undefined,
  visitId: string,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  if (!previous || !previous.data.some((item) => item.id === visitId)) {
    return previous;
  }

  const data = previous.data.filter((item) => item.id !== visitId);
  const total = Math.max(0, previous.meta.total - 1);

  return {
    data,
    meta: buildListMeta(previous.meta, total, args)
  };
}

function removeVisitFromDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  visitId: string
): DashboardTodayVisitsResponse | undefined {
  if (!previous || !previous.some((item) => item.id === visitId)) {
    return previous;
  }

  return previous.filter((item) => item.id !== visitId);
}

function replaceVisitInList(
  previous: VisitListResponse | undefined,
  replacedVisitId: string,
  visit: VisitResponse,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const hasReplacedVisit = previous.data.some(
    (item) => item.id === replacedVisitId
  );
  if (!hasReplacedVisit) {
    return mergeVisitIntoList(previous, visit, args);
  }

  const data = previous.data.filter((item) => item.id !== replacedVisitId);
  const total = Math.max(0, previous.meta.total - 1);
  const withoutReplacedVisit = {
    data,
    meta: buildListMeta(previous.meta, total, args)
  };

  return mergeVisitIntoList(withoutReplacedVisit, visit, args);
}

export function syncVisitResponseToCache(
  queryClient: QueryClient,
  visit: VisitResponse
): void {
  syncVisitResponseToCacheWithRollbacks(queryClient, visit, []);
  syncTreatmentPlansForVisit(queryClient, visit);
}

export function syncOptimisticPatientVisitsToCache(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const computedIds = new Set(visits.map((visit) => visit.id));
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;
    if (!isVisitListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];
    if (args.patientId && args.patientId !== patientId) {
      continue;
    }

    queryClient.setQueryData<VisitListResponse>(queryKey, (previous) => {
      if (!previous) {
        return previous;
      }

      let next = previous;
      const filteredData = previous.data.filter((row) => {
        if (row.patientId !== patientId) {
          return true;
        }

        return computedIds.has(row.id);
      });

      if (filteredData.length !== previous.data.length) {
        next = {
          data: filteredData,
          meta: buildListMeta(
            previous.meta,
            Math.max(
              0,
              previous.meta.total - (previous.data.length - filteredData.length)
            ),
            args
          )
        };
      }

      for (const visit of visits) {
        if (visit.patientId !== patientId) {
          continue;
        }

        const existingVisit = next.data.find((row) => row.id === visit.id);
        const mergedVisit = mergeVisitWithCachedInvoiceLink(
          existingVisit,
          visit
        );
        const merged = mergeVisitIntoList(next, mergedVisit, args);
        if (merged) {
          next = merged;
        }
      }

      return next;
    });
  }

  for (const visit of visits) {
    const cachedVisit = getVisitFromCache(queryClient, visit.id);
    syncVisitResponseToCache(
      queryClient,
      mergeVisitWithCachedInvoiceLink(cachedVisit, visit)
    );
  }
}

export function syncOptimisticToothHistoryFromVisits(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const data = visits
    .flatMap((visit) =>
      visit.toothTreatments.map((treatment) => ({
        id: treatment.id,
        toothNumber: treatment.toothNumber,
        toothNumbers: treatment.toothNumbers ?? [treatment.toothNumber],
        scope: treatment.scope ?? 'tooth',
        treatmentId: treatment.treatmentId,
        treatmentName: treatment.treatmentName,
        treatmentColor: treatment.treatmentColor,
        treatmentCode: treatment.treatmentCode ?? null,
        effectivePrice: treatment.effectivePrice,
        visitId: visit.id,
        visitTitle: visit.title ?? null,
        visitStatus: visit.status,
        visitDentition: visit.dentition,
        visitDate: visit.scheduledAt ?? visit.createdAt,
        dentistName: visit.dentistName ?? null
      }))
    )
    .sort((left, right) => {
      const leftTime = left.visitDate ? Date.parse(left.visitDate) : 0;
      const rightTime = right.visitDate ? Date.parse(right.visitDate) : 0;

      return rightTime - leftTime;
    });

  queryClient.setQueryData<ToothHistoryResponse>(
    visitQueries.toothHistory(patientId).queryKey,
    { data }
  );
}

export function collectCachedVisitsForPatient(
  queryClient: QueryClient,
  patientId: string
): VisitResponse[] {
  const visitsById = new Map<string, VisitResponse>();
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;
    if (!isVisitListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];
    if (args.patientId && args.patientId !== patientId) {
      continue;
    }

    const list = queryClient.getQueryData<VisitListResponse>(queryKey);
    for (const visit of list?.data ?? []) {
      if (visit.patientId === patientId) {
        visitsById.set(visit.id, visit);
      }
    }
  }

  return Array.from(visitsById.values());
}

export function syncOptimisticToothHistoryAfterVisitUpdate(
  queryClient: QueryClient,
  patientId: string,
  updatedVisit: VisitResponse
): void {
  const visitsById = new Map(
    collectCachedVisitsForPatient(queryClient, patientId).map((visit) => [
      visit.id,
      visit
    ])
  );

  visitsById.set(updatedVisit.id, updatedVisit);
  syncOptimisticToothHistoryFromVisits(
    queryClient,
    patientId,
    Array.from(visitsById.values())
  );
}

export function applyOptimisticVisitUpdate(
  queryClient: QueryClient,
  visitId: string,
  body: UpdateVisitRequest
): OptimisticVisitUpdateSnapshot {
  const cachedVisit = getVisitFromCache(queryClient, visitId);
  if (!cachedVisit) {
    return createNoopVisitUpdateSnapshot();
  }

  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);
  const optimisticVisit = applyVisitPatch(cachedVisit, body);
  syncVisitResponseToCache(queryClient, optimisticVisit);
  const statSnapshot = syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, optimisticVisit)
  );

  return {
    rollback: mergeBillingRollbackWithStats(
      () => restoreQueryCacheSnapshots(queryClient, snapshots),
      statSnapshot
    )
  };
}

export function applyOptimisticVisitPriceDelta(
  queryClient: QueryClient,
  visitId: string,
  totalPriceDelta: number
): OptimisticVisitUpdateSnapshot {
  if (!Number.isFinite(totalPriceDelta) || totalPriceDelta === 0) {
    return createNoopVisitUpdateSnapshot();
  }

  const cachedVisit = getVisitFromCache(queryClient, visitId);
  if (!cachedVisit) {
    return createNoopVisitUpdateSnapshot();
  }

  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);
  const nextTotalPrice = Math.max(0, cachedVisit.totalPrice + totalPriceDelta);
  const optimisticVisit: VisitResponse = {
    ...cachedVisit,
    totalPrice: nextTotalPrice,
    updatedAt: new Date().toISOString()
  };
  syncVisitResponseToCache(queryClient, optimisticVisit);
  const statSnapshot = syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, optimisticVisit)
  );

  return {
    rollback: mergeBillingRollbackWithStats(
      () => restoreQueryCacheSnapshots(queryClient, snapshots),
      statSnapshot
    )
  };
}

export function getToothTreatmentPriceDelta(
  visit: VisitResponse,
  change:
    | { type: 'add'; effectivePrice: number }
    | { type: 'remove'; toothTreatmentId: string }
    | {
        type: 'update';
        toothTreatmentId: string;
        effectivePrice: number;
      }
): number {
  if (change.type === 'add') {
    return change.effectivePrice;
  }

  const line = visit.toothTreatments.find(
    (item) => item.id === change.toothTreatmentId
  );
  if (!line) {
    return 0;
  }

  if (change.type === 'remove') {
    return -(line.effectivePrice ?? 0);
  }

  return change.effectivePrice - (line.effectivePrice ?? 0);
}

export function applyOptimisticBatchSyncVisits(
  queryClient: QueryClient,
  visits: VisitResponse[],
  operations: Pick<BatchSyncOperations, 'createVisits' | 'deleteVisitIds'>
): OptimisticVisitUpdateSnapshot {
  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);
  const deletedIds = new Set(operations.deleteVisitIds ?? []);
  const pendingCreateTempIds = new Set(
    (operations.createVisits ?? [])
      .map((visit) => visit.clientTempId)
      .filter((id): id is string => !!id)
  );

  for (const visitId of deletedIds) {
    applyOptimisticVisitDeleteBilling(queryClient, visitId);
    removeVisitFromCache(queryClient, visitId);
    removeDashboardTodayVisitFromCache(queryClient, visitId);
  }

  const activeVisits = visits.filter(
    (visit) => !deletedIds.has(visit.id) && !pendingCreateTempIds.has(visit.id)
  );

  for (const visit of activeVisits) {
    syncVisitResponseToCache(queryClient, visit);
  }

  const statSnapshot = syncCrossEntityBillingFromVisits(
    queryClient,
    activeVisits
  );

  return {
    rollback: mergeBillingRollbackWithStats(
      () => restoreQueryCacheSnapshots(queryClient, snapshots),
      statSnapshot
    )
  };
}

export function replaceOptimisticVisitUpdate(
  queryClient: QueryClient,
  snapshot: OptimisticVisitUpdateSnapshot,
  visit: VisitResponse
): void {
  snapshot.rollback();
  syncVisitResponseToCache(queryClient, visit);
  void syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, visit)
  );
}

function replaceVisitInCache(
  queryClient: QueryClient,
  replacedVisitId: string,
  visit: VisitResponse
): void {
  const replacedDetailQueryKey = getVisitDetailQueryKey(replacedVisitId);
  if (replacedDetailQueryKey) {
    queryClient.removeQueries({
      queryKey: replacedDetailQueryKey,
      exact: true
    });
  }

  const detailQueryKey = getVisitDetailQueryKey(visit.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, visit);
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;

    if (!isVisitListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];

    queryClient.setQueryData<VisitListResponse>(queryKey, (previous) =>
      replaceVisitInList(previous, replacedVisitId, visit, args)
    );
  }
}

export function syncVisitResponsesToCache(
  queryClient: QueryClient,
  visits: VisitResponse[]
): void {
  for (const visit of visits) {
    syncVisitResponseToCache(queryClient, visit);
  }
}

export function getVisitFromCache(
  queryClient: QueryClient,
  visitId: string
): VisitResponse | null {
  const detailQueryKey = getVisitDetailQueryKey(visitId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<VisitResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
    const visit = list?.data.find((item) => item.id === visitId);
    if (visit) {
      return visit;
    }
  }

  return null;
}

export function getDashboardTodayVisitCacheSnapshots(
  queryClient: QueryClient,
  visitId: string
): DashboardTodayVisitCacheSnapshot[] {
  const snapshots: DashboardTodayVisitCacheSnapshot[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isDashboardTodayVisitsQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;
    if (!isDashboardTodayVisitsQueryKey(queryKey)) {
      continue;
    }

    const list =
      queryClient.getQueryData<DashboardTodayVisitsResponse>(queryKey);
    const index = list?.findIndex((item) => item.id === visitId) ?? -1;
    if (list && index !== -1) {
      snapshots.push({
        queryKey,
        visit: list[index]!,
        index
      });
    }
  }

  return snapshots;
}

export function restoreDashboardTodayVisitCacheSnapshots(
  queryClient: QueryClient,
  snapshots: DashboardTodayVisitCacheSnapshot[]
): void {
  for (const snapshot of snapshots) {
    queryClient.setQueryData<DashboardTodayVisitsResponse>(
      snapshot.queryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        if (previous.some((item) => item.id === snapshot.visit.id)) {
          return previous.map((item) =>
            item.id === snapshot.visit.id ? snapshot.visit : item
          );
        }

        const next = [...previous];
        next.splice(Math.min(snapshot.index, next.length), 0, snapshot.visit);

        return next;
      }
    );
  }
}

export function collectCachedVisitIdsForTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId: string
): string[] {
  const ids = new Set<string>();
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    if (!isVisitListQueryKey(query.queryKey)) {
      continue;
    }

    const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
    for (const visit of list?.data ?? []) {
      if (visit.treatmentPlanId === treatmentPlanId) {
        ids.add(visit.id);
      }
    }
  }

  return Array.from(ids);
}

export function removeVisitFromCache(
  queryClient: QueryClient,
  visitId: string
): void {
  const cachedVisit = getVisitFromCache(queryClient, visitId);
  const detailQueryKey = getVisitDetailQueryKey(visitId);
  if (detailQueryKey) {
    queryClient.removeQueries({
      queryKey: detailQueryKey,
      exact: true
    });
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isVisitListQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const queryKey = query.queryKey;

    if (!isVisitListQueryKey(queryKey)) {
      continue;
    }

    const args = queryKey[2];

    queryClient.setQueryData<VisitListResponse>(queryKey, (previous) =>
      removeVisitFromList(previous, visitId, args)
    );
  }

  if (cachedVisit?.treatmentPlanId) {
    removeVisitFromTreatmentPlanCache(
      queryClient,
      cachedVisit.treatmentPlanId,
      visitId
    );
  }
}

export function removeDashboardTodayVisitFromCache(
  queryClient: QueryClient,
  visitId: string
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isDashboardTodayVisitsQueryKey(query.queryKey)
  });

  for (const query of queries) {
    queryClient.setQueryData<DashboardTodayVisitsResponse>(
      query.queryKey,
      (previous) => removeVisitFromDashboardTodayVisits(previous, visitId)
    );
  }
}

export const OPTIMISTIC_VISIT_ID_PREFIX = 'optimistic-visit:';

function isOptimisticVisitId(id: string | null | undefined): boolean {
  return isOptimisticId(id, OPTIMISTIC_VISIT_ID_PREFIX);
}

export function isOptimisticVisit(
  visit: Pick<VisitResponse, 'id' | 'isOptimistic'>
): boolean {
  return visit.isOptimistic === true || isOptimisticVisitId(visit.id);
}

function createOptimisticVisitId() {
  return createOptimisticId(OPTIMISTIC_VISIT_ID_PREFIX);
}

function buildOptimisticVisit(body: CreateVisitRequest): VisitResponse {
  const nowIso = new Date().toISOString();
  const scheduledAt = body.scheduledAt ?? null;
  const optimisticInvoiceId = body.treatmentPlanId
    ? null
    : createOptimisticInvoiceId();
  const patientName =
    body.optimisticContext?.patientName?.trim() ?? body.title?.trim() ?? '';

  return {
    id: createOptimisticVisitId(),
    patientId: body.patientId,
    patientName,
    dentistId: body.dentistId,
    branchId: body.branchId,
    treatmentPlanId: body.treatmentPlanId ?? null,
    organizationId: body.optimisticContext?.organizationId ?? '',
    title: body.title ?? null,
    notes: body.notes ?? null,
    treatmentPriceOverrides: body.treatmentPriceOverrides ?? {},
    dentition: body.dentition ?? 'adult',
    status: scheduledAt ? 'scheduled' : 'draft',
    scheduledAt,
    endTime: body.endTime ?? null,
    checkedInAt: null,
    completedAt: null,
    patientArrived: false,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: body.optimisticContext?.dentistName ?? '',
    isDentistArchived: false,
    toothTreatments: [],
    stockItems: [],
    invoiceId: optimisticInvoiceId,
    invoiceStatus: optimisticInvoiceId ? 'pending' : null,
    invoicePaidAmount: optimisticInvoiceId ? 0 : null,
    createdAt: nowIso,
    updatedAt: nowIso,
    isOptimistic: true
  };
}

export interface OptimisticVisitCreateResult {
  visit: VisitResponse;
  rollback: () => void;
}

export function applyOptimisticVisitCreate(
  queryClient: QueryClient,
  body: CreateVisitRequest
): OptimisticVisitCreateResult {
  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);
  const planInvoiceFields = body.treatmentPlanId
    ? resolvePlanInvoiceFieldsForVisit(queryClient, body.treatmentPlanId)
    : null;
  const optimisticVisit = {
    ...buildOptimisticVisit(body),
    ...(planInvoiceFields ?? {})
  };
  syncVisitResponseToCache(queryClient, optimisticVisit);
  if (optimisticVisit.invoiceId) {
    upsertOptimisticInvoiceCachesForVisit(queryClient, optimisticVisit);
  }
  const billingStatSnapshot = syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, optimisticVisit)
  );
  const visitStatSnapshot = applyStatImpacts(queryClient, [
    ...buildVisitMyPatientImpacts({
      resourceDentistId: optimisticVisit.dentistId,
      patientId: optimisticVisit.patientId,
      countDelta: 1
    })
  ]);
  const statSnapshot =
    billingStatSnapshot && visitStatSnapshot
      ? {
          rollback: () => {
            billingStatSnapshot.rollback();
            visitStatSnapshot.rollback();
          },
          skippedQueryNames: new Set([
            ...billingStatSnapshot.skippedQueryNames,
            ...visitStatSnapshot.skippedQueryNames
          ])
        }
      : (billingStatSnapshot ?? visitStatSnapshot);

  return {
    visit: optimisticVisit,
    rollback: mergeBillingRollbackWithStats(() => {
      restoreQueryCacheSnapshots(queryClient, snapshots);
      removeVisitFromCache(queryClient, optimisticVisit.id);
      removeDashboardTodayVisitFromCache(queryClient, optimisticVisit.id);
      if (
        optimisticVisit.invoiceId &&
        isOptimisticInvoiceId(optimisticVisit.invoiceId)
      ) {
        removeInvoiceFromCache(queryClient, optimisticVisit.invoiceId);
      }
    }, statSnapshot)
  };
}

export function replaceOptimisticVisitInCache(
  queryClient: QueryClient,
  optimisticVisitId: string,
  visit: VisitResponse
): void {
  replaceVisitInCache(queryClient, optimisticVisitId, visit);
}

export function replaceOptimisticVisitCreate(
  queryClient: QueryClient,
  optimisticVisitId: string,
  visit: VisitResponse
): void {
  const nextVisit = {
    ...visit,
    isOptimistic: undefined
  };
  replaceOptimisticVisitInCache(queryClient, optimisticVisitId, nextVisit);
  removeDashboardTodayVisitFromCache(queryClient, optimisticVisitId);
  syncVisitResponseToCache(queryClient, nextVisit);
  if (nextVisit.invoiceId) {
    upsertOptimisticInvoiceCachesForVisit(queryClient, nextVisit);
  }
  void syncCrossEntityBillingFromVisits(
    queryClient,
    collectBillingSnapshotsForVisit(queryClient, nextVisit)
  );
}

export function applyOptimisticToothTreatmentStatImpacts(
  queryClient: QueryClient,
  visit: VisitResponse,
  treatmentTitle: string,
  countDelta: number
): StatOptimisticSnapshot | null {
  return applyStatImpacts(
    queryClient,
    buildPopularTreatmentImpacts({
      resourceDentistId: visit.dentistId,
      treatmentTitle,
      countDelta
    })
  );
}

export function rollbackOptimisticVisitCreate(
  queryClient: QueryClient,
  optimisticVisitId: string
): void {
  const visit = getVisitFromCache(queryClient, optimisticVisitId);
  removeVisitFromCache(queryClient, optimisticVisitId);
  removeDashboardTodayVisitFromCache(queryClient, optimisticVisitId);
  if (visit?.invoiceId && isOptimisticInvoiceId(visit.invoiceId)) {
    removeInvoiceFromCache(queryClient, visit.invoiceId);
  }
}
