import {
  floorTimestampToIntervalMs,
  getPatientActivityReferenceTimestampMs,
} from "@naab/shared/patient-activity";
import { DEFAULT_LIST_PAGE_SIZE } from "@naab/shared/listing";
import { getReservationsInitialVisitListParams } from "@naab/shared/warmup-reservations";
import type { Id } from "../../_generated/dataModel";
import type { WarmupClientHints } from "./types";

const HOUR_MS = 60 * 60 * 1000;
const MINUTES_TO_MS = 60 * 1000;
const LOCAL_MONTH_REFERENCE_DAY = 15;
const LOCAL_MONTH_REFERENCE_HOUR = 12;
/** Matches `NOTIFICATIONS_POPOVER_LIMIT` in naab-fe. */
export const NOTIFICATIONS_WARMUP_LIMIT = 20;
export const ALL_BRANCH_STOCK_SCOPE_VALUE = "__all_branches__";

/** Matches `useTablePageQuery` defaults in naab-fe (`initialPage` 1, `initialPageSize` 10). */
export const DEFAULT_TABLE_PAGE = 1;
export const DEFAULT_TABLE_PAGE_SIZE = DEFAULT_LIST_PAGE_SIZE;

export function buildTablePageListParams(
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    page: DEFAULT_TABLE_PAGE,
    limit: DEFAULT_TABLE_PAGE_SIZE,
    ...extra,
  };
}

export function buildTablePageSourceParams(
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    limit: 1,
    ...extra,
  };
}

export { floorTimestampToIntervalMs, getPatientActivityReferenceTimestampMs };

export function buildPatientListParams(nowMs: number = Date.now()) {
  return buildTablePageListParams({
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs),
  });
}

export function buildBranchListParams() {
  return buildTablePageListParams();
}

export function buildFamilyListParams() {
  return {
    page: 1,
    limit: 100,
    sortOrder: "asc" as const,
  };
}

export function buildTreatmentListParams() {
  return buildTablePageListParams();
}

export function buildStaffListParams() {
  return {};
}

export function buildInvoiceListParams() {
  return {};
}

export function buildReportListParams() {
  return {};
}

export function getSalesStatsQueryParams(
  nowMs: number = Date.now(),
  timezoneOffsetMinutes = new Date(nowMs).getTimezoneOffset(),
) {
  const localNowMs = nowMs - timezoneOffsetMinutes * MINUTES_TO_MS;
  const localNow = new Date(localNowMs);
  const referenceTimestamp =
    Date.UTC(
      localNow.getUTCFullYear(),
      localNow.getUTCMonth(),
      LOCAL_MONTH_REFERENCE_DAY,
      LOCAL_MONTH_REFERENCE_HOUR,
      0,
      0,
      0,
    ) +
    timezoneOffsetMinutes * MINUTES_TO_MS;

  return {
    referenceTimestamp,
    timezoneOffsetMinutes,
  };
}

/** Matches default reservations calendar mount (doctor day view). */
export function getVisitRangeForSearch(nowMs: number = Date.now()) {
  return getReservationsInitialVisitListParams(nowMs);
}

export function getTodayVisitsReferenceTimestampMs(
  nowMs: number,
  timezoneOffsetMinutes: number,
): number {
  const localNow = nowMs - timezoneOffsetMinutes * MINUTES_TO_MS;
  const localDate = new Date(localNow);

  return (
    Date.UTC(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate(),
      12,
      0,
      0,
      0,
    ) +
    timezoneOffsetMinutes * MINUTES_TO_MS
  );
}

export function getDashboardCashFlowParams(nowMs: number = Date.now()) {
  return {
    period: "weekly" as const,
    referenceTimestamp: floorTimestampToIntervalMs(nowMs),
  };
}

export function getDashboardTodayVisitsParams(
  nowMs: number = Date.now(),
  hints?: WarmupClientHints,
) {
  const timezoneOffsetMinutes =
    hints?.timezoneOffsetMinutes ?? new Date(nowMs).getTimezoneOffset();

  return {
    referenceTimestamp: getTodayVisitsReferenceTimestampMs(
      nowMs,
      timezoneOffsetMinutes,
    ),
    timezoneOffsetMinutes,
  };
}

export function buildStockListParams(branchId?: string) {
  const scope: Record<string, unknown> = {};
  if (branchId && branchId !== ALL_BRANCH_STOCK_SCOPE_VALUE) {
    scope.branchId = branchId;
  }

  return buildTablePageListParams(scope);
}

export function buildStockSourceListParams(branchId?: string) {
  const scope: Record<string, unknown> = {};
  if (branchId && branchId !== ALL_BRANCH_STOCK_SCOPE_VALUE) {
    scope.branchId = branchId;
  }

  return buildTablePageSourceParams(scope);
}

export function resolveStockBranchScope(
  branches: ReadonlyArray<{ id: string; isMain?: boolean | null }>,
  hints?: WarmupClientHints,
): string | undefined {
  if (branches.length === 1) {
    return branches[0]?.id;
  }

  const preference = hints?.stockBranchScope ?? ALL_BRANCH_STOCK_SCOPE_VALUE;
  if (
    preference !== ALL_BRANCH_STOCK_SCOPE_VALUE &&
    branches.some((branch) => branch.id === preference)
  ) {
    return preference;
  }

  return undefined;
}

export function buildMedicineListParams(clinicId: Id<"clinics">) {
  return { clinicId };
}

export function buildAllergyListParams(clinicId: Id<"clinics">) {
  return { clinicId };
}

export function getAdminUsersReferenceTimestampMs(nowMs: number = Date.now()) {
  return floorTimestampToIntervalMs(nowMs);
}

export function buildAdminUsersListParams(nowMs: number = Date.now()) {
  const referenceTimestamp = getAdminUsersReferenceTimestampMs(nowMs);

  return buildTablePageListParams({
    includeArchived: true,
    referenceTimestamp,
  });
}

