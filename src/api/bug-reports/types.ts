import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type BugReportsListResponse =
  paths['/api/v1/bug-reports']['get']['responses']['200']['content']['application/json'];

export type BugReportResponse =
  paths['/api/v1/bug-reports/{bugReportId}']['get']['responses']['200']['content']['application/json'];

export type BugReportListItem = BugReportsListResponse['data'][number];

export type CreateBugReportRequest = NonNullable<
  paths['/api/v1/bug-reports']['post']['requestBody']
>['content']['application/json'];

export type CreateBugReportResponse =
  paths['/api/v1/bug-reports']['post']['responses']['201']['content']['application/json'];

export type CreateBugReportReplayUploadUrlRequest = NonNullable<
  paths['/api/v1/bug-reports/replay-upload-url']['post']['requestBody']
>['content']['application/json'];

export type CreateBugReportReplayUploadUrlResponse =
  paths['/api/v1/bug-reports/replay-upload-url']['post']['responses']['200']['content']['application/json'];

export type BugReportReplayUrlResponse =
  paths['/api/v1/bug-reports/{bugReportId}/replay-url']['get']['responses']['200']['content']['application/json'];

export type BugReportReplayBookmarksResponse =
  paths['/api/v1/bug-reports/{bugReportId}/replay-bookmarks']['get']['responses']['200']['content']['application/json'];

export type ReplayBookmarkItem =
  BugReportReplayBookmarksResponse['bookmarks'][number];

export type CreateBugReportReplayBookmarkRequest = NonNullable<
  paths['/api/v1/bug-reports/{bugReportId}/replay-bookmarks']['post']['requestBody']
>['content']['application/json'];

export type CreateBugReportReplayBookmarkResponse =
  paths['/api/v1/bug-reports/{bugReportId}/replay-bookmarks']['post']['responses']['201']['content']['application/json'];

export type GetBugReportsQueryParams = NonNullable<
  paths['/api/v1/bug-reports']['get']['parameters']['query']
>;

export type BugReportsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
