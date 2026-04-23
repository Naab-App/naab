import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  GetSuperAdminBugReportsQueryParams,
  SuperAdminBugReportDetailResponse,
  SuperAdminBugReportsListResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getSuperAdminBugReportsFn(
  params?: GetSuperAdminBugReportsQueryParams
): Promise<SuperAdminBugReportsListResponse> {
  return (await requireConvexClient().query(convexApi.bugReports.adminList, {
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    organizationId: params?.organizationId,
    reportedByUserId: params?.reportedByUserId
  })) as SuperAdminBugReportsListResponse;
}

async function getSuperAdminBugReportFn(
  bugReportId: string
): Promise<SuperAdminBugReportDetailResponse> {
  return (await requireConvexClient().query(convexApi.bugReports.adminGet, {
    bugReportId
  })) as unknown as SuperAdminBugReportDetailResponse;
}

export const functions = {
  getBugReports: getSuperAdminBugReportsFn,
  getBugReport: getSuperAdminBugReportFn
};

export { getSuperAdminBugReportFn, getSuperAdminBugReportsFn };
