import type { BranchCollectionResponse } from '@/lib/convex/data/branches';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type ExportJobListResponse = FunctionReturnType<typeof api.exports.list>;
export type ExportJobListItem = ExportJobListResponse['data'][number];
export type ExportJobResponse = FunctionReturnType<typeof api.exports.get>;
export type ExportDownloadUrlResponse = FunctionReturnType<
  typeof api.exports.getDownloadUrl
>;

export type CreateExportJobRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.exports.create>
>;
export type CreateExportJobResponse = FunctionReturnType<
  typeof api.exports.create
>;

export type CancelExportJobRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.exports.cancel>
>;
export type CancelExportJobResponse = FunctionReturnType<
  typeof api.exports.cancel
>;

export type GetExportJobsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.exports.list>
>;

export type ExportEntityType = ExportJobResponse['entityType'];
export type ExportFileFormat = ExportJobResponse['format'];
export type ExportJobStatus = ExportJobResponse['status'];
export type ExportDuration = ExportJobResponse['duration'];

export type ReportBranchesResponse = BranchCollectionResponse;
export type ReportBranch = ReportBranchesResponse[number];
export type ReportBranchSummary = ReportBranch;

export interface ExportDownloadResponse {
  blob: Blob;
  contentType: string;
  fileName: string;
}

export interface ReportsQueryOptions {
  enabled?: boolean;
}
