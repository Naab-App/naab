import { ensureData } from '@/api/common';
import { apiClient } from '@/api/openapi-instance';
import { appEnv } from '@/config/env';

import type {
  CreateExportJobRequest,
  ExportDownloadResponse,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from './types';

const EXPORTS_COLLECTION_PATH = '/api/v1/exports';
const EXPORTS_ITEM_PATH = '/api/v1/exports/{exportId}';
const EXPORTS_CANCEL_PATH = '/api/v1/exports/{exportId}/cancel';

function inferDefaultFileName(
  exportId: string,
  contentType: string | null
): string {
  if (contentType?.includes('sheet')) {
    return `export-${exportId}.xlsx`;
  }
  return `export-${exportId}.csv`;
}

function parseFileName(contentDisposition: string | null): string | null {
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }

  const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  if (plainMatch?.[1]) {
    return plainMatch[1];
  }

  return null;
}

async function getExportsFn(params?: GetExportJobsQueryParams) {
  const response = await apiClient.GET(
    EXPORTS_COLLECTION_PATH as never,
    {
      params: { query: params }
    } as never
  );

  return ensureData(
    response.data as ExportJobListResponse | undefined,
    EXPORTS_COLLECTION_PATH
  );
}

async function getExportFn(exportId: string) {
  const response = await apiClient.GET(
    EXPORTS_ITEM_PATH as never,
    {
      params: { path: { exportId } }
    } as never
  );

  return ensureData(
    response.data as ExportJobResponse | undefined,
    `/api/v1/exports/${exportId}`
  );
}

async function createExportFn(body: CreateExportJobRequest) {
  const response = await apiClient.POST(
    EXPORTS_COLLECTION_PATH as never,
    {
      body
    } as never
  );

  return ensureData(
    response.data as ExportJobResponse | undefined,
    EXPORTS_COLLECTION_PATH
  );
}

async function cancelExportFn(exportId: string) {
  const response = await apiClient.POST(
    EXPORTS_CANCEL_PATH as never,
    {
      params: { path: { exportId } }
    } as never
  );

  return ensureData(
    response.data as ExportJobResponse | undefined,
    `/api/v1/exports/${exportId}/cancel`
  );
}

async function downloadExportFn(
  exportId: string
): Promise<ExportDownloadResponse> {
  const response = await fetch(
    `${appEnv.VITE_API_BASE_URL}/api/v1/exports/${exportId}/download`,
    {
      method: 'GET',
      credentials: 'include'
    }
  );

  if (!response.ok) {
    let message = 'Failed to download export file';
    try {
      const errorBody = (await response.json()) as {
        error?: { message?: string };
        message?: string;
      };
      message =
        errorBody?.error?.message ??
        errorBody?.message ??
        `${message} (${response.status})`;
    } catch {
      message = `${message} (${response.status})`;
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const contentType = response.headers.get('content-type') ?? blob.type ?? '';
  const contentDisposition = response.headers.get('content-disposition');
  const fileName =
    parseFileName(contentDisposition) ??
    inferDefaultFileName(exportId, contentType);

  return {
    blob,
    contentType,
    fileName
  };
}

export const functions = {
  getExports: getExportsFn,
  getExport: getExportFn,
  createExport: createExportFn,
  cancelExport: cancelExportFn,
  downloadExport: downloadExportFn
};

export {
  cancelExportFn,
  createExportFn,
  downloadExportFn,
  getExportFn,
  getExportsFn
};
