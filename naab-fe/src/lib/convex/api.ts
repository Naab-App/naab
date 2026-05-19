import { api as convexApi } from '@convex-be/_generated/api';
import type { FunctionReturnType } from 'convex/server';

export const api = convexApi;

export * from './query-options';

export type ConvexClinicRole = FunctionReturnType<
  typeof convexApi.roles.listForClinic
>[number];

export type ConvexBugReportDetail = FunctionReturnType<
  typeof convexApi.bugReports.get
>;
export type ConvexReplayBookmark = FunctionReturnType<
  typeof convexApi.bugReports.listReplayBookmarks
>['bookmarks'][number];
