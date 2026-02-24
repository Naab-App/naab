import type { UseQueryOptions } from '@tanstack/react-query';
import type { PaginatedResponse } from '../common/api-helpers';

export type ExportEntityType = 'payments' | 'invoices' | 'expenses';
export type ExportFileFormat = 'csv' | 'xlsx';
export type ExportJobStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';
export type ExportDuration =
  | 'last_day'
  | 'last_week'
  | 'last_month'
  | 'last_year'
  | 'all_time';

export interface ExportJobResponse {
  id: string;
  organizationId: string;
  createdByUserId: string;
  createdByName: string | null;
  entityType: ExportEntityType;
  format: ExportFileFormat;
  status: ExportJobStatus;
  duration: ExportDuration;
  branchId: string | null;
  branchName: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  rowCount: number;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ExportJobListResponse = PaginatedResponse<ExportJobResponse>;

export interface CreateExportJobRequest {
  entityType: ExportEntityType;
  format: ExportFileFormat;
  duration: ExportDuration;
  branchId?: string;
}

export interface GetExportJobsQueryParams {
  page?: number;
  limit?: number;
  status?: ExportJobStatus;
  entityType?: ExportEntityType;
  search?: string;
  filter?: string;
}

export interface ExportDownloadResponse {
  blob: Blob;
  contentType: string;
  fileName: string;
}

export type ExportsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
