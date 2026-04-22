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

export interface ExportJobListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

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

export interface ExportJobListResponse {
  data: ExportJobResponse[];
  meta: ExportJobListMeta;
}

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

export interface ExportDownloadUrlResponse {
  url: string;
  fileName: string;
  contentType: string;
}

export interface ExportDownloadResponse {
  blob: Blob;
  contentType: string;
  fileName: string;
}

export interface ReportsBranchSummary {
  id: string;
  clinicId: string;
  name: string;
  code: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  isMain: boolean;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}
