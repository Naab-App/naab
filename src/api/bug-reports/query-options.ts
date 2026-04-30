import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetBugReportsQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetBugReportsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getBugReports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),

  detail: (bugReportId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(bugReportId),
      queryFn: () => functions.getBugReport(bugReportId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),

  replayUrl: (bugReportId: string) =>
    tanstackQueryOptions({
      queryKey: keys.replayUrl(bugReportId),
      queryFn: () => functions.getBugReportReplayUrl(bugReportId),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    }),

  replayBookmarks: (bugReportId: string) =>
    tanstackQueryOptions({
      queryKey: keys.replayBookmarksFor(bugReportId),
      queryFn: () => functions.getBugReportReplayBookmarks(bugReportId),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    })
};

export const bugReportsQueryOptions = queryOptions;
