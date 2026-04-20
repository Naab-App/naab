import type { paths } from '@/@types/generated/api';

export type SuperAdminBugReportsListResponse =
  paths['/api/v1/super-admin/bug-reports']['get']['responses']['200']['content']['application/json'];

export type SuperAdminBugReportListItem =
  SuperAdminBugReportsListResponse['data'][number];

export type GetSuperAdminBugReportsQueryParams =
  paths['/api/v1/super-admin/bug-reports']['get']['parameters']['query'];

export type SuperAdminBugReportDetailResponse =
  paths['/api/v1/super-admin/bug-reports/{bugReportId}']['get']['responses']['200']['content']['application/json'];
