import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetSuperAdminBugReportsQueryParams } from './types';

export const queryOptions = {
  bugReportsList: (params?: GetSuperAdminBugReportsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.bugReportsList(params),
      queryFn: () => functions.getBugReports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),

  bugReportDetail: (bugReportId: string) =>
    tanstackQueryOptions({
      queryKey: keys.bugReportDetail(bugReportId),
      queryFn: () => functions.getBugReport(bugReportId),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    })
};

export const superAdminQueryOptions = queryOptions;
