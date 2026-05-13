import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  getConvexQueryArgs,
  getListLimit,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  isOptimisticId,
  isRecord,
  setQueryDataWithOptionalOptimisticRollback,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
import type { CurrentUser } from '@/lib/convex/data/auth';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import type {
  CancelExportJobRequest,
  CreateExportJobRequest,
  CreateExportJobResponse,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from '@/lib/convex/data/reports/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const EXPORT_LIST_QUERY_NAME = getFunctionName(convexApi.exports.list);
const OPTIMISTIC_EXPORT_JOB_ID_PREFIX = 'optimistic-export-job:';
const DEFAULT_EXPORT_LIST_LIMIT = 50;
const CANCELLABLE_EXPORT_JOB_STATUSES = new Set<ExportJobResponse['status']>([
  'pending',
  'processing'
]);

export interface OptimisticExportJobSnapshot {
  optimisticExportJob: ExportJobResponse | null;
  rollback: () => void;
}

function createOptimisticExportJobId(): ExportJobResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_EXPORT_JOB_ID_PREFIX
  ) as ExportJobResponse['id'];
}

export function isOptimisticExportJobId(
  id: string | null | undefined
): boolean {
  return isOptimisticId(id, OPTIMISTIC_EXPORT_JOB_ID_PREFIX);
}

function createNoopSnapshot(): OptimisticExportJobSnapshot {
  return {
    optimisticExportJob: null,
    rollback: () => undefined
  };
}

function getDisplayName(currentUser: CurrentUser | null): string | null {
  if (!currentUser) {
    return null;
  }

  const firstName = currentUser.firstName?.trim() ?? '';
  const lastName = currentUser.lastName?.trim() ?? '';
  const fullName = `${firstName} ${lastName}`.trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const name = currentUser.name?.trim();

  return name && name.length > 0 ? name : null;
}

function getBranchFromCachedValue(
  value: unknown,
  branchId: string
): { id: string; name: string } | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const branch = getBranchFromCachedValue(item, branchId);
      if (branch) {
        return branch;
      }
    }

    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  if (value.id === branchId && typeof value.name === 'string') {
    return { id: branchId, name: value.name };
  }

  if (Array.isArray(value.data)) {
    const branch = getBranchFromCachedValue(value.data, branchId);
    if (branch) {
      return branch;
    }
  }

  if (Array.isArray(value.branches)) {
    return getBranchFromCachedValue(value.branches, branchId);
  }

  return null;
}

function getCachedBranch(
  queryClient: QueryClient,
  branchId: string | undefined
): { id: string; name: string } | null {
  if (!branchId) {
    return null;
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isConvexQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const branch = getBranchFromCachedValue(query.state.data, branchId);
    if (branch) {
      return branch;
    }
  }

  return null;
}

function buildOptimisticExportJob(
  queryClient: QueryClient,
  body: CreateExportJobRequest,
  currentUser: CurrentUser | null
): ExportJobResponse {
  const nowIso = new Date().toISOString();
  const branch = getCachedBranch(queryClient, body.branchId);

  return {
    id: createOptimisticExportJobId(),
    organizationId: '' as ExportJobResponse['organizationId'],
    createdByUserId: (currentUser?._id ??
      '') as ExportJobResponse['createdByUserId'],
    createdByName: getDisplayName(currentUser),
    entityType: body.entityType,
    format: body.format,
    status: 'pending',
    duration: body.duration,
    branchId: branch?.id ?? body.branchId ?? null,
    branchName: branch?.name ?? null,
    fileName: null,
    fileSizeBytes: null,
    rowCount: 0,
    errorMessage: null,
    startedAt: null,
    finishedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function matchesSearch(
  exportJob: ExportJobResponse,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  const values = [
    exportJob.createdByName,
    exportJob.branchName,
    exportJob.entityType,
    exportJob.format,
    exportJob.status,
    exportJob.duration,
    exportJob.fileName
  ];

  return values.some((value) =>
    String(value ?? '')
      .toLowerCase()
      .includes(needle)
  );
}

function matchesExportListArgs(
  exportJob: ExportJobResponse,
  args: GetExportJobsQueryParams,
  isExistingListItem: boolean
): boolean {
  if (args.entityType && args.entityType !== exportJob.entityType) {
    return false;
  }
  if (args.status && args.status !== exportJob.status) {
    return false;
  }
  if (!matchesSearch(exportJob, args.search)) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
}

function sortExportJobs(data: ExportJobResponse[]): ExportJobResponse[] {
  return [...data].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
  );
}

function upsertExportJobInList(
  previous: ExportJobListResponse | undefined,
  exportJob: ExportJobResponse,
  args: GetExportJobsQueryParams
): ExportJobListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === exportJob.id
  );
  const shouldInclude = matchesExportListArgs(
    exportJob,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== exportJob.id),
          meta: updatePaginatedMetaTotal(previous.meta, -1)
        };
  }

  if (existingIndex === -1 && !isFirstPageArgs(args)) {
    return {
      ...previous,
      meta: updatePaginatedMetaTotal(previous.meta, 1)
    };
  }

  const mergedData =
    existingIndex === -1
      ? [exportJob, ...previous.data]
      : previous.data.map((item) =>
          item.id === exportJob.id ? exportJob : item
        );
  const data = sortExportJobs(mergedData).slice(
    0,
    getListLimit(args, previous.meta, DEFAULT_EXPORT_LIST_LIMIT)
  );

  return {
    ...previous,
    data,
    meta:
      existingIndex === -1
        ? updatePaginatedMetaTotal(previous.meta, 1)
        : previous.meta
  };
}

function removeExportJobFromList(
  previous: ExportJobListResponse | undefined,
  exportJobId: string
): ExportJobListResponse | undefined {
  if (!previous || !previous.data.some((item) => item.id === exportJobId)) {
    return previous;
  }

  return {
    ...previous,
    data: previous.data.filter((item) => item.id !== exportJobId),
    meta: updatePaginatedMetaTotal(previous.meta, -1)
  };
}

function replaceExportJobInList(
  previous: ExportJobListResponse | undefined,
  optimisticExportJobId: string,
  exportJob: ExportJobResponse,
  args: GetExportJobsQueryParams
): ExportJobListResponse | undefined {
  const withoutOptimisticExportJob = removeExportJobFromList(
    previous,
    optimisticExportJobId
  );

  return upsertExportJobInList(withoutOptimisticExportJob, exportJob, args);
}

function getExportJobDetailQueryKey(exportJobId: string) {
  return isLikelyConvexDocumentId(exportJobId)
    ? reportQueries.detail(exportJobId).queryKey
    : null;
}

function getCachedExportJobFromLists(
  queryClient: QueryClient,
  exportJobId: string
): ExportJobResponse | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, EXPORT_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const previous = queryClient.getQueryData<ExportJobListResponse>(
      query.queryKey
    );
    const exportJob = previous?.data.find((item) => item.id === exportJobId);

    if (exportJob) {
      return exportJob;
    }
  }

  return null;
}

function getCachedExportJob(
  queryClient: QueryClient,
  exportJobId: string
): ExportJobResponse | null {
  const detailQueryKey = getExportJobDetailQueryKey(exportJobId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<ExportJobResponse>(detailQueryKey);
    if (detail?.id === exportJobId) {
      return detail;
    }
  }

  return getCachedExportJobFromLists(queryClient, exportJobId);
}

function buildOptimisticCancelledExportJob(
  exportJob: ExportJobResponse
): ExportJobResponse {
  const nowIso = new Date().toISOString();

  return {
    ...exportJob,
    status: 'cancelled',
    finishedAt: exportJob.finishedAt ?? nowIso,
    updatedAt: nowIso
  };
}

export function syncExportJobToCache(
  queryClient: QueryClient,
  exportJob: ExportJobResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getExportJobDetailQueryKey(exportJob.id);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<ExportJobResponse>(
      queryClient,
      detailQueryKey,
      () => exportJob,
      rollbacks
    );
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, EXPORT_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    setQueryDataWithOptionalOptimisticRollback<ExportJobListResponse>(
      queryClient,
      query.queryKey,
      (previous) =>
        upsertExportJobInList(
          previous,
          exportJob,
          args as GetExportJobsQueryParams
        ),
      rollbacks
    );
  }
}

export function applyOptimisticExportJobCreate(
  queryClient: QueryClient,
  body: CreateExportJobRequest,
  currentUser: CurrentUser | null
): OptimisticExportJobSnapshot {
  const optimisticExportJob = buildOptimisticExportJob(
    queryClient,
    body,
    currentUser
  );
  const rollbacks: OptimisticCacheRollback[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, EXPORT_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    setQueryDataWithOptionalOptimisticRollback<ExportJobListResponse>(
      queryClient,
      query.queryKey,
      (previous) =>
        upsertExportJobInList(
          previous,
          optimisticExportJob,
          args as GetExportJobsQueryParams
        ),
      rollbacks
    );
  }

  if (rollbacks.length === 0) {
    return createNoopSnapshot();
  }

  return {
    optimisticExportJob,
    rollback: createOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function replaceOptimisticExportJobCreate(
  queryClient: QueryClient,
  snapshot: OptimisticExportJobSnapshot,
  data: CreateExportJobResponse
): void {
  if (!snapshot.optimisticExportJob) {
    syncExportJobToCache(queryClient, data);

    return;
  }

  snapshot.rollback();
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, EXPORT_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    queryClient.setQueryData<ExportJobListResponse>(
      query.queryKey,
      (previous) =>
        replaceExportJobInList(
          previous,
          snapshot.optimisticExportJob!.id,
          data,
          args as GetExportJobsQueryParams
        )
    );
  }
}

export function applyOptimisticExportJobCancel(
  queryClient: QueryClient,
  body: CancelExportJobRequest
): OptimisticExportJobSnapshot {
  const cachedExportJob = getCachedExportJob(queryClient, body.exportJobId);
  if (
    !cachedExportJob ||
    !CANCELLABLE_EXPORT_JOB_STATUSES.has(cachedExportJob.status)
  ) {
    return createNoopSnapshot();
  }

  const optimisticExportJob =
    buildOptimisticCancelledExportJob(cachedExportJob);
  const rollbacks: OptimisticCacheRollback[] = [];
  syncExportJobToCache(queryClient, optimisticExportJob, rollbacks);

  return {
    optimisticExportJob,
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}
