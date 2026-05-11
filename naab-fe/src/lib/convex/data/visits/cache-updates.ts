import { api as convexApi } from '@/lib/convex/api';
import type {
  DashboardTodayVisit,
  DashboardTodayVisitsResponse
} from '@/lib/convex/data/dashboard/types';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import type {
  GetVisitsQueryParams,
  VisitListResponse,
  VisitResponse
} from '@/lib/convex/data/visits/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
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
  unknown
];

export interface DashboardTodayVisitCacheSnapshot {
  queryKey: DashboardTodayVisitsQueryKey;
  visit: DashboardTodayVisit;
  index: number;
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
    queryKey[1] === DASHBOARD_TODAY_VISITS_QUERY_NAME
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
  optimisticVisitId: string,
  visit: VisitResponse,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const hasOptimisticVisit = previous.data.some(
    (item) => item.id === optimisticVisitId
  );
  if (!hasOptimisticVisit) {
    return mergeVisitIntoList(previous, visit, args);
  }

  const data = previous.data.filter((item) => item.id !== optimisticVisitId);
  const total = Math.max(0, previous.meta.total - 1);
  const withoutOptimisticVisit = {
    data,
    meta: buildListMeta(previous.meta, total, args)
  };

  return mergeVisitIntoList(withoutOptimisticVisit, visit, args);
}

export function syncVisitResponseToCache(
  queryClient: QueryClient,
  visit: VisitResponse
): void {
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
      mergeVisitIntoList(previous, visit, args)
    );
  }
}

export function replaceOptimisticVisitInCache(
  queryClient: QueryClient,
  optimisticVisitId: string,
  visit: VisitResponse
): void {
  const optimisticDetailQueryKey = getVisitDetailQueryKey(optimisticVisitId);
  if (optimisticDetailQueryKey) {
    queryClient.removeQueries({
      queryKey: optimisticDetailQueryKey,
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
      replaceVisitInList(previous, optimisticVisitId, visit, args)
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
