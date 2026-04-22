import { useMemo } from 'react';
import type {
  ExportDownloadResponse,
  ExportDownloadUrlResponse,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from '@/@types/pages/_app/reports';
import type { ConvexBranch } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from 'convex/react';

const DEFAULT_EXPORT_LIST_LIMIT = 50;

const EMPTY_EXPORT_JOB_LIST_RESPONSE: ExportJobListResponse = {
  data: [],
  meta: {
    page: 1,
    limit: DEFAULT_EXPORT_LIST_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  }
};

const EMPTY_REPORT_BRANCHES: ConvexBranch[] = [];
const TERMINAL_EXPORT_JOB_STATUSES = new Set<ExportJobResponse['status']>([
  'completed',
  'failed',
  'cancelled'
]);
const EXPORT_STATUS_POLL_INTERVAL_MS = 300;
const EXPORT_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

interface ConvexQueryOptions {
  enabled?: boolean;
}

function compactExportQueryParams(
  params?: GetExportJobsQueryParams
): GetExportJobsQueryParams {
  return {
    ...(params?.page !== undefined ? { page: params.page } : {}),
    ...(params?.limit !== undefined ? { limit: params.limit } : {}),
    ...(params?.status !== undefined ? { status: params.status } : {}),
    ...(params?.entityType !== undefined
      ? { entityType: params.entityType }
      : {}),
    ...(params?.search !== undefined ? { search: params.search } : {}),
    ...(params?.filter !== undefined ? { filter: params.filter } : {})
  };
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function useConvexExportJobs(
  params?: GetExportJobsQueryParams,
  options: ConvexQueryOptions = {}
) {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const queryArgs = useMemo(
    () => compactExportQueryParams(params),
    [
      params?.entityType,
      params?.filter,
      params?.limit,
      params?.page,
      params?.search,
      params?.status
    ]
  );
  const response = useQuery(
    convexApi.exports.list,
    convexAuthedQuerySkip || options.enabled === false ? 'skip' : queryArgs
  );

  return {
    data: response ?? EMPTY_EXPORT_JOB_LIST_RESPONSE,
    isLoading: response === undefined
  };
}

export function useConvexExportJob(
  exportJobId: string | undefined,
  options: ConvexQueryOptions = {}
) {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const response = useQuery(
    convexApi.exports.get,
    convexAuthedQuerySkip || options.enabled === false || !exportJobId
      ? 'skip'
      : { exportJobId }
  );

  return {
    data: response ?? null,
    isLoading: Boolean(exportJobId) && response === undefined
  };
}

export function useConvexReportBranches(options: ConvexQueryOptions = {}) {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const response = useQuery(
    convexApi.branches.list,
    convexAuthedQuerySkip || options.enabled === false ? 'skip' : {}
  );

  return {
    data: response ?? EMPTY_REPORT_BRANCHES,
    isLoading: response === undefined
  };
}

export function useCreateConvexExportJob() {
  return useMutation(convexApi.exports.create);
}

export function useCancelConvexExportJob() {
  return useMutation(convexApi.exports.cancel);
}

export async function prefetchConvexExportJobs(
  params?: GetExportJobsQueryParams
): Promise<void> {
  if (!convexClient) {
    return;
  }

  await convexClient.query(
    convexApi.exports.list,
    compactExportQueryParams(params)
  );
}

export async function getConvexExportJob(
  exportJobId: string
): Promise<ExportJobResponse> {
  return await requireConvexClient().query(convexApi.exports.get, {
    exportJobId
  });
}

export async function getConvexExportDownloadUrl(
  exportJobId: string
): Promise<ExportDownloadUrlResponse> {
  return await requireConvexClient().query(convexApi.exports.getDownloadUrl, {
    exportJobId
  });
}

export async function downloadConvexExportFile(
  exportJobId: string
): Promise<ExportDownloadResponse> {
  const download = await getConvexExportDownloadUrl(exportJobId);
  const response = await fetch(download.url);

  if (!response.ok) {
    throw new Error(`Failed to download export file (${response.status})`);
  }

  const blob = await response.blob();

  return {
    blob,
    contentType: response.headers.get('content-type') ?? download.contentType,
    fileName: download.fileName
  };
}

export async function waitForConvexExportJobCompletion(
  exportJobId: string
): Promise<ExportJobResponse> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < EXPORT_STATUS_MAX_WAIT_MS) {
    const exportJob = await getConvexExportJob(exportJobId);

    if (TERMINAL_EXPORT_JOB_STATUSES.has(exportJob.status)) {
      return exportJob;
    }

    await wait(EXPORT_STATUS_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out while waiting for export completion.');
}
