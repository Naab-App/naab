import {
  api as convexApi,
  internal as convexInternal
} from '@convex-be/_generated/api';
import type { FunctionReturnType } from 'convex/server';

export const api = convexApi;
export const internal = convexInternal;

export * from './query-options';

export type ConvexPendingInvitation = FunctionReturnType<
  typeof convexApi.invitations.listMine
>[number];

export type ConvexClinicRole = FunctionReturnType<
  typeof convexApi.roles.listForClinic
>[number];

export type ConvexToothHistoryResponse = FunctionReturnType<
  typeof convexApi.visits.getToothHistoryByPatient
>;
export type ConvexBugReportDetail = FunctionReturnType<
  typeof convexApi.bugReports.get
>;
export type ConvexReplayBookmark = FunctionReturnType<
  typeof convexApi.bugReports.listReplayBookmarks
>['bookmarks'][number];

type TreasurySummaryResponse = FunctionReturnType<
  typeof convexApi.treasury.getSummary
>;
export type ConvexTreasurySummaryDentistRow =
  TreasurySummaryResponse['byDentist'][number];
export type ConvexTreasurySummaryTransactionRow =
  TreasurySummaryResponse['recentTransactions'][number];
export type ConvexTreasurySummary = TreasurySummaryResponse;
export type ConvexTreasuryDentistEarning =
  TreasurySummaryResponse['byDentist'][number];
export type ConvexTreasuryRecentTransaction =
  TreasurySummaryResponse['recentTransactions'][number];
