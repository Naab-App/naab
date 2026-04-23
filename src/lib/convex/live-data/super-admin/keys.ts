import type { GetSuperAdminBugReportsQueryParams } from '../common/api-types';

export const keys = {
  all: ['super-admin'] as const,

  bugReports: () => [...keys.all, 'bug-reports'] as const,
  bugReportsList: (params?: GetSuperAdminBugReportsQueryParams) =>
    [...keys.bugReports(), 'list', params] as const,

  bugReportDetail: (bugReportId: string) =>
    [...keys.bugReports(), 'detail', bugReportId] as const
};

export const superAdminKeys = keys;
