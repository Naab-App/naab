import type { GetBugReportsQueryParams } from './types';

export const keys = {
  all: ['bug-reports'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetBugReportsQueryParams) =>
    [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (bugReportId: string) => [...keys.details(), bugReportId] as const,

  replayUrls: () => [...keys.all, 'replay-url'] as const,
  replayUrl: (bugReportId: string) =>
    [...keys.replayUrls(), bugReportId] as const,

  replayBookmarks: () => [...keys.all, 'replay-bookmarks'] as const,
  replayBookmarksFor: (bugReportId: string) =>
    [...keys.replayBookmarks(), bugReportId] as const,

  create: ['bug-reports', 'create'] as const,
  replayUploadUrl: ['bug-reports', 'replay-upload-url'] as const
};

export const bugReportsKeys = keys;
