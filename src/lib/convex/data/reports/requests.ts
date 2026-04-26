import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toExportDownloadUrlRequestArgs,
  toExportJobRequestArgs
} from '@/lib/convex/data/reports/queries';
import type {
  ExportDownloadResponse,
  ExportDownloadUrlResponse,
  ExportJobResponse
} from '@/lib/convex/data/reports/types';

const TERMINAL_EXPORT_JOB_STATUSES = new Set<ExportJobResponse['status']>([
  'completed',
  'failed',
  'cancelled'
]);
const EXPORT_STATUS_POLL_INTERVAL_MS = 300;
const EXPORT_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function getExportJobFn(exportJobId: string): Promise<ExportJobResponse> {
  return await requireConvexClient().query(
    convexApi.exports.get,
    toExportJobRequestArgs(exportJobId)
  );
}

async function getExportDownloadUrlFn(
  exportJobId: string
): Promise<ExportDownloadUrlResponse> {
  return await requireConvexClient().query(
    convexApi.exports.getDownloadUrl,
    toExportDownloadUrlRequestArgs(exportJobId)
  );
}

async function downloadExportFileFn(
  exportJobId: string
): Promise<ExportDownloadResponse> {
  const download = await getExportDownloadUrlFn(exportJobId);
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

async function waitForExportJobCompletionFn(
  exportJobId: string
): Promise<ExportJobResponse> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < EXPORT_STATUS_MAX_WAIT_MS) {
    const exportJob = await getExportJobFn(exportJobId);

    if (TERMINAL_EXPORT_JOB_STATUSES.has(exportJob.status)) {
      return exportJob;
    }

    await wait(EXPORT_STATUS_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out while waiting for export completion.');
}

export const functions = {
  getExportJob: getExportJobFn,
  getExportDownloadUrl: getExportDownloadUrlFn,
  downloadExportFile: downloadExportFileFn,
  waitForExportJobCompletion: waitForExportJobCompletionFn
};

export {
  downloadExportFileFn,
  getExportDownloadUrlFn,
  getExportJobFn,
  waitForExportJobCompletionFn
};
