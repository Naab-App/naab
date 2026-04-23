import { useQuery } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetSuperAdminBugReportsQueryParams } from '../common/api-types';

export const hooks = {
  useSuperAdminBugReports: (params?: GetSuperAdminBugReportsQueryParams) => {
    return useQuery({
      queryKey: keys.bugReportsList(params),
      queryFn: () => functions.getBugReports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    });
  },

  useSuperAdminBugReport: (bugReportId: string | undefined) => {
    return useQuery({
      queryKey: keys.bugReportDetail(bugReportId ?? ''),
      queryFn: () => {
        if (!bugReportId) {
          throw new Error('bugReportId required');
        }

        return functions.getBugReport(bugReportId);
      },
      enabled: Boolean(bugReportId),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    });
  }
};
