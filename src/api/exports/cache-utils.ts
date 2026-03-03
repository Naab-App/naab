import type { QueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { keys } from './keys';
import type {
  CreateExportJobRequest,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from './types';

interface SessionData {
  data: {
    user: {
      id: string;
      name: string;
    };
  } | null;
}

type ExportListSnapshot = [
  readonly unknown[],
  ExportJobListResponse | undefined
];

export interface CreateExportOptimisticContext {
  tempExportId: string;
  previousLists: ExportListSnapshot[];
}

export interface CancelExportOptimisticContext {
  previousDetail: ExportJobResponse | undefined;
  previousLists: ExportListSnapshot[];
}

function extractListParams(
  queryKey: readonly unknown[]
): GetExportJobsQueryParams | undefined {
  return queryKey[2] as GetExportJobsQueryParams | undefined;
}

function shouldIncludeExportInList(
  exportJob: ExportJobResponse,
  params?: GetExportJobsQueryParams
): boolean {
  if (!params) return true;
  if (params.entityType && params.entityType !== exportJob.entityType) {
    return false;
  }
  if (params.status && params.status !== exportJob.status) {
    return false;
  }
  if (params.search || params.filter) {
    return false;
  }
  if ((params.page ?? 1) > 1) {
    return false;
  }

  return true;
}

function dedupeById(items: ExportJobResponse[]): ExportJobResponse[] {
  const seenIds = new Set<string>();

  return items.filter((item) => {
    if (seenIds.has(item.id)) {
      return false;
    }
    seenIds.add(item.id);

    return true;
  });
}

function buildListSnapshot(
  list: ExportJobListResponse,
  data: ExportJobResponse[],
  total: number
): ExportJobListResponse {
  const limit =
    list.meta.limit > 0 ? list.meta.limit : Math.max(1, data.length);
  const limitedData = data.slice(0, limit);

  return {
    ...list,
    data: limitedData,
    meta: {
      ...list.meta,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNextPage: total > list.meta.page * limit
    }
  };
}

function restoreListSnapshots(
  queryClient: QueryClient,
  previousLists: ExportListSnapshot[]
): void {
  for (const [queryKey, snapshot] of previousLists) {
    queryClient.setQueryData(queryKey, snapshot);
  }
}

function getSessionUser(
  queryClient: QueryClient
): { id: string; name: string } | null {
  const session = queryClient.getQueryData<SessionData>(auth.keys.session);

  if (!session?.data?.user) return null;

  return { id: session.data.user.id, name: session.data.user.name };
}

function buildOptimisticExport(
  body: CreateExportJobRequest,
  tempExportId: string,
  user: { id: string; name: string } | null
): ExportJobResponse {
  const now = new Date().toISOString();

  return {
    id: tempExportId,
    organizationId: '',
    createdByUserId: user?.id ?? '',
    createdByName: user?.name ?? null,
    entityType: body.entityType,
    format: body.format,
    status: 'pending',
    duration: body.duration,
    branchId: body.branchId ?? null,
    branchName: null,
    fileName: null,
    fileSizeBytes: null,
    rowCount: 0,
    errorMessage: null,
    startedAt: null,
    finishedAt: null,
    createdAt: now,
    updatedAt: now
  };
}

export async function onMutateCreateExport(
  queryClient: QueryClient,
  body: CreateExportJobRequest
): Promise<CreateExportOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });

  const previousLists = queryClient.getQueriesData<ExportJobListResponse>({
    queryKey: keys.lists()
  });
  const tempExportId = `temp-export-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const user = getSessionUser(queryClient);
  const optimisticExport = buildOptimisticExport(body, tempExportId, user);

  for (const [queryKey, list] of previousLists) {
    if (!list) continue;
    const params = extractListParams(queryKey);
    if (!shouldIncludeExportInList(optimisticExport, params)) {
      continue;
    }

    const nextData = dedupeById([optimisticExport, ...list.data]);
    const nextTotal = list.meta.total + 1;

    queryClient.setQueryData<ExportJobListResponse>(
      queryKey,
      buildListSnapshot(list, nextData, nextTotal)
    );
  }

  return { tempExportId, previousLists };
}

export function onErrorCreateExport(
  queryClient: QueryClient,
  context: CreateExportOptimisticContext | undefined
): void {
  if (!context) return;
  restoreListSnapshots(queryClient, context.previousLists);
}

export function onSuccessCreateExport(
  queryClient: QueryClient,
  exportJob: ExportJobResponse,
  context: CreateExportOptimisticContext | undefined
): void {
  queryClient.setQueryData(keys.detail(exportJob.id), exportJob);

  const listQueries = queryClient.getQueriesData<ExportJobListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey, list] of listQueries) {
    if (!list) continue;

    const params = extractListParams(queryKey);
    const shouldInclude = shouldIncludeExportInList(exportJob, params);
    const hadTemp = context?.tempExportId
      ? list.data.some((item) => item.id === context.tempExportId)
      : false;
    const hadActual = list.data.some((item) => item.id === exportJob.id);

    let nextData = list.data;
    let nextTotal = list.meta.total;

    if (hadTemp && context?.tempExportId) {
      nextData = list.data.map((item) =>
        item.id === context.tempExportId ? exportJob : item
      );
      nextData = dedupeById(nextData);

      if (!shouldInclude) {
        nextData = nextData.filter((item) => item.id !== exportJob.id);
        nextTotal = Math.max(0, nextTotal - 1);
      }
    } else if (hadActual) {
      nextData = list.data.map((item) =>
        item.id === exportJob.id ? exportJob : item
      );

      if (!shouldInclude) {
        nextData = nextData.filter((item) => item.id !== exportJob.id);
        nextTotal = Math.max(0, nextTotal - 1);
      }
    } else if (shouldInclude) {
      nextData = dedupeById([exportJob, ...list.data]);
      nextTotal = nextTotal + 1;
    }

    queryClient.setQueryData<ExportJobListResponse>(
      queryKey,
      buildListSnapshot(list, nextData, nextTotal)
    );
  }
}

export async function onMutateCancelExport(
  queryClient: QueryClient,
  exportId: string
): Promise<CancelExportOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
  await queryClient.cancelQueries({ queryKey: keys.detail(exportId) });

  const previousDetail = queryClient.getQueryData<ExportJobResponse>(
    keys.detail(exportId)
  );
  const previousLists = queryClient.getQueriesData<ExportJobListResponse>({
    queryKey: keys.lists()
  });
  const updatedAt = new Date().toISOString();

  if (previousDetail) {
    queryClient.setQueryData<ExportJobResponse>(keys.detail(exportId), {
      ...previousDetail,
      status: 'cancelled',
      updatedAt
    });
  }

  for (const [queryKey, list] of previousLists) {
    if (!list) continue;

    queryClient.setQueryData<ExportJobListResponse>(queryKey, {
      ...list,
      data: list.data.map((item) =>
        item.id === exportId
          ? { ...item, status: 'cancelled', updatedAt }
          : item
      )
    });
  }

  return { previousDetail, previousLists };
}

export function onErrorCancelExport(
  queryClient: QueryClient,
  exportId: string,
  context: CancelExportOptimisticContext | undefined
): void {
  if (!context) return;

  if (context.previousDetail) {
    queryClient.setQueryData(keys.detail(exportId), context.previousDetail);
  }
  restoreListSnapshots(queryClient, context.previousLists);

  void queryClient.invalidateQueries({ queryKey: keys.lists(), exact: false });
  void queryClient.invalidateQueries({ queryKey: keys.detail(exportId) });
}

export function onSuccessCancelExport(
  queryClient: QueryClient,
  exportJob: ExportJobResponse
): void {
  queryClient.setQueryData(keys.detail(exportJob.id), exportJob);
  queryClient.setQueriesData<ExportJobListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === exportJob.id ? exportJob : item
        )
      };
    }
  );
}
