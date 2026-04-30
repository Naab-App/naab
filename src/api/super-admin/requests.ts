import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  GetSuperAdminBugReportsQueryParams,
  SuperAdminBugReportDetailResponse,
  SuperAdminBugReportsListResponse
} from './types';

async function getSuperAdminBugReportsFn(
  params?: GetSuperAdminBugReportsQueryParams
): Promise<SuperAdminBugReportsListResponse> {
  const response = await apiClient.GET('/api/v1/super-admin/bug-reports', {
    params: { query: params ?? {} }
  });

  return ensureData(
    response.data as SuperAdminBugReportsListResponse | undefined,
    '/api/v1/super-admin/bug-reports'
  );
}

async function getSuperAdminBugReportFn(
  bugReportId: string
): Promise<SuperAdminBugReportDetailResponse> {
  const response = await apiClient.GET(
    '/api/v1/super-admin/bug-reports/{bugReportId}',
    {
      params: { path: { bugReportId } }
    }
  );

  return ensureData(
    response.data as SuperAdminBugReportDetailResponse | undefined,
    `/api/v1/super-admin/bug-reports/${bugReportId}`
  );
}

export const functions = {
  getBugReports: getSuperAdminBugReportsFn,
  getBugReport: getSuperAdminBugReportFn
};

export {
  getSuperAdminBugReportFn,
  getSuperAdminBugReportsFn
};
