import type { Id } from "../../_generated/dataModel";
import type { WarmupClientHints } from "./types";

const HOUR_MS = 60 * 60 * 1000;
const MINUTES_TO_MS = 60 * 1000;
const LOCAL_MONTH_REFERENCE_DAY = 15;
const LOCAL_MONTH_REFERENCE_HOUR = 12;
const RESERVATION_VISIT_RANGE_PAST_DAYS = 7;
const RESERVATION_VISIT_RANGE_FUTURE_DAYS = 30;
export const ALL_BRANCH_STOCK_SCOPE_VALUE = "__all_branches__";

/** Matches `useTablePageQuery` defaults in naab-fe (`initialPage` 1, `initialPageSize` 10). */
export const DEFAULT_TABLE_PAGE = 1;
export const DEFAULT_TABLE_PAGE_SIZE = 10;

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

export function floorTimestampToIntervalMs(
  nowMs: number = Date.now(),
  intervalMs: number = HOUR_MS,
): number {
  return Math.floor(nowMs / intervalMs) * intervalMs;
}

export function getPatientActivityReferenceTimestampMs(
  nowMs: number = Date.now(),
): number {
  return floorTimestampToIntervalMs(nowMs);
}

export function buildPatientListParams(nowMs: number = Date.now()) {
  return buildTablePageListParams({
    includeInactive: true,
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs),
  });
}

export function buildPatientSourceListParams(nowMs: number = Date.now()) {
  return {
    includeInactive: true,
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs),
    limit: 1,
  };
}

export function buildBranchListParams() {
  return buildTablePageListParams({ includeInactive: true });
}

export function buildBranchSourceListParams() {
  return buildTablePageSourceParams({ includeInactive: true });
}

export function buildFamilyListParams() {
  return {
    page: 1,
    limit: 100,
    sortOrder: "asc" as const,
  };
}

export function buildFamilySourceListParams() {
  return {
    page: 1,
    limit: 1,
    sortOrder: "asc" as const,
  };
}

export function buildTreatmentListParams() {
  return buildTablePageListParams();
}

export function buildTreatmentSourceListParams() {
  return buildTablePageSourceParams();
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

export function getVisitRangeForSearch(nowMs: number = Date.now()) {
  const baseDate = new Date(nowMs);
  baseDate.setHours(0, 0, 0, 0);

  const start = new Date(baseDate);
  start.setDate(start.getDate() - RESERVATION_VISIT_RANGE_PAST_DAYS);

  const end = new Date(baseDate);
  end.setDate(end.getDate() + RESERVATION_VISIT_RANGE_FUTURE_DAYS);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    sortBy: "scheduledAt" as const,
    sortOrder: "asc" as const,
  };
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

export function buildAdminUsersSourceListParams(nowMs: number = Date.now()) {
  const referenceTimestamp = getAdminUsersReferenceTimestampMs(nowMs);

  return buildTablePageSourceParams({
    includeArchived: true,
    referenceTimestamp,
  });
}
