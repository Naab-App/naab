import { api as convexApi } from '@/lib/convex/api';
import type { CurrentUser } from '@/lib/convex/data/auth';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import type {
  CreateExportJobRequest,
  CreateExportJobResponse,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from '@/lib/convex/data/reports/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  getListLimit,
  isConvexQueryKey,
  isFirstPageArgs,
  isRecord,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData,
  updatePaginatedMetaTotal
} from '@/lib/convex/optimistics';
import { DEFAULT_EXPORT_LIST_LIMIT } from '@naab/shared/clinical';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const EXPORT_LIST_QUERY_NAME = getFunctionName(convexApi.exports.list);
const OPTIMISTIC_EXPORT_JOB_ID_PREFIX = 'optimistic-export-job:';

interface OptimisticExportJobSnapshot {
  optimisticExportJob: ExportJobResponse | null;
  rollback: () => void;
}

const NOOP_EXPORT_JOB_SNAPSHOT: OptimisticExportJobSnapshot = {
  optimisticExportJob: null,
  rollback: () => undefined
};

interface BranchRef {
  id: string;
  name: string;
}
type ExportListUpdater = (
  previous: ExportJobListResponse | undefined,
  args: GetExportJobsQueryParams
) => ExportJobListResponse | undefined;

function updateExportLists(
  queryClient: QueryClient,
  updater: ExportListUpdater,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<ExportJobListResponse>(
    queryClient,
    EXPORT_LIST_QUERY_NAME,
    (previous, args) =>
      args ? updater(previous, args as GetExportJobsQueryParams) : previous,
    rollbacks
  );
}

function getDisplayName(currentUser: CurrentUser | null): string | null {
  if (!currentUser) {
    return null;
  }
  const fullName = [currentUser.firstName, currentUser.lastName]
    .map((part) => getTrimmedName(part) ?? '')
    .join(' ')
    .trim();

  return fullName.length > 0 ? fullName : getTrimmedName(currentUser.name);
}

function getBranchFromCachedValue(
  value: unknown,
  branchId: string
): BranchRef | null {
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
  for (const key of ['data', 'branches'] as const) {
    if (Array.isArray(value[key])) {
      const branch = getBranchFromCachedValue(value[key], branchId);
      if (branch) {
        return branch;
      }
    }
  }

  return null;
}

function getCachedBranch(
  queryClient: QueryClient,
  branchId: string | undefined
): BranchRef | null {
  if (!branchId) {
    return null;
  }
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) => isConvexQueryKey(entry.queryKey)
  })) {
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
    id: createOptimisticId(
      OPTIMISTIC_EXPORT_JOB_ID_PREFIX
    ) as ExportJobResponse['id'],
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

  return [
    exportJob.createdByName,
    exportJob.branchName,
    exportJob.entityType,
    exportJob.format,
    exportJob.status,
    exportJob.duration,
    exportJob.fileName
  ].some((value) => textIncludes(String(value ?? ''), needle));
}

function matchesExportListArgs(
  exportJob: ExportJobResponse,
  args: GetExportJobsQueryParams,
  isExistingListItem: boolean
): boolean {
  return (
    (!args.entityType || args.entityType === exportJob.entityType) &&
    (!args.status || args.status === exportJob.status) &&
    matchesSearch(exportJob, args.search) &&
    (!args.filter || isExistingListItem)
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
    (item: ExportJobResponse) => item.id === exportJob.id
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
          data: previous.data.filter(
            (item: ExportJobResponse) => item.id !== exportJob.id
          ),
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
      : previous.data.map((item: ExportJobResponse) =>
          item.id === exportJob.id ? exportJob : item
        );

  return {
    ...previous,
    data: [...mergedData]
      .sort(
        (left, right) =>
          Date.parse(right.createdAt) - Date.parse(left.createdAt)
      )
      .slice(0, getListLimit(args, previous.meta, DEFAULT_EXPORT_LIST_LIMIT)),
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
  if (
    !previous ||
    !previous.data.some((item: ExportJobResponse) => item.id === exportJobId)
  ) {
    return previous;
  }

  return {
    ...previous,
    data: previous.data.filter(
      (item: ExportJobResponse) => item.id !== exportJobId
    ),
    meta: updatePaginatedMetaTotal(previous.meta, -1)
  };
}

function getExportJobDetailQueryKey(exportJobId: string) {
  return isLikelyConvexDocumentId(exportJobId)
    ? reportQueries.detail(exportJobId).queryKey
    : null;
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
  updateExportLists(
    queryClient,
    (previous, args) => upsertExportJobInList(previous, exportJob, args),
    rollbacks
  );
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
  updateExportLists(
    queryClient,
    (previous, args) =>
      upsertExportJobInList(previous, optimisticExportJob, args),
    rollbacks
  );
  if (rollbacks.length === 0) {
    return NOOP_EXPORT_JOB_SNAPSHOT;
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
  updateExportLists(queryClient, (previous, args) =>
    upsertExportJobInList(
      removeExportJobFromList(previous, snapshot.optimisticExportJob!.id),
      data,
      args
    )
  );
}
