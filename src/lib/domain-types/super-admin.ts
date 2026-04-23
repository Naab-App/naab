import type { LegacyDataHookOptions } from './legacy-query-options';

export interface SuperAdminBugReportsListResponse {
  data: Array<{
    id: string;
    organizationId: string;
    organizationName: string;
    reportedByUserId: string | null;
    reportedByName: string;
    reportedByEmail: string;
    title: string;
    currentUrl: string;
    recordedAt: string;
    durationMs: number;
    eventCount: number;
    replaySizeBytes: number;
    createdAt: string;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type SuperAdminBugReportListItem =
  SuperAdminBugReportsListResponse['data'][number];

export interface GetSuperAdminBugReportsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  organizationId?: string;
  reportedByUserId?: string;
}

export type SuperAdminBugReportDetailResponse = Record<string, unknown>;

export type SuperAdminQueryOptions<TData> = LegacyDataHookOptions<TData>;
