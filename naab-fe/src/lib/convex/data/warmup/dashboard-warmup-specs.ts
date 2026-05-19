import { api as convexApi } from '@/lib/convex/api';
import { convexQueryOptions } from '@/lib/convex/query-options';
import { floorTimestampToIntervalMs } from '@/utils/common/floor-timestamp-to-interval';

const MINUTES_TO_MS = 60 * 1000;

interface BuildDashboardWarmupQuerySpecsOptions {
  nowMs?: number;
  timezoneOffsetMinutes?: number;
  branchId?: string;
}

function getDashboardTodayVisitsParams(
  nowMs: number,
  timezoneOffsetMinutes: number
) {
  const localNow = nowMs - timezoneOffsetMinutes * MINUTES_TO_MS;
  const localDate = new Date(localNow);

  return {
    referenceTimestamp:
      Date.UTC(
        localDate.getUTCFullYear(),
        localDate.getUTCMonth(),
        localDate.getUTCDate(),
        12,
        0,
        0,
        0
      ) +
      timezoneOffsetMinutes * MINUTES_TO_MS,
    timezoneOffsetMinutes
  };
}

export function buildDashboardWarmupQuerySpecs(
  options: BuildDashboardWarmupQuerySpecsOptions = {}
) {
  const nowMs = options.nowMs ?? Date.now();
  const timezoneOffsetMinutes =
    options.timezoneOffsetMinutes ?? new Date(nowMs).getTimezoneOffset();
  const stockOverviewArgs = options.branchId
    ? { branchId: options.branchId }
    : {};

  return [
    convexQueryOptions(convexApi.dashboard.getKpiStats, {}),
    convexQueryOptions(convexApi.dashboard.getCashFlow, {
      period: 'weekly',
      referenceTimestamp: floorTimestampToIntervalMs(nowMs)
    }),
    convexQueryOptions(convexApi.dashboard.getPopularTreatments, {}),
    convexQueryOptions(
      convexApi.dashboard.getStockOverviewForActiveClinic,
      stockOverviewArgs
    ),
    convexQueryOptions(
      convexApi.dashboard.getTodayVisits,
      getDashboardTodayVisitsParams(nowMs, timezoneOffsetMinutes)
    ),
    convexQueryOptions(convexApi.dashboard.listPatients, {})
  ];
}
