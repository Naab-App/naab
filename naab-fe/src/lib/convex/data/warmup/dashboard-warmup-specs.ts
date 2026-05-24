import { api as convexApi } from '@/lib/convex/api';
import { convexQueryOptions } from '@/lib/convex/query-options';
import { floorTimestampToIntervalMs } from '@naab/shared/time';
import { getDashboardTodayVisitsQueryParams } from '@/utils/pages/_app/dashboard/get-dashboard-today-visits-reference-timestamp';

interface BuildDashboardWarmupQuerySpecsOptions {
  nowMs?: number;
  timezoneOffsetMinutes?: number;
  branchId?: string;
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
      getDashboardTodayVisitsQueryParams(nowMs, timezoneOffsetMinutes)
    ),
    convexQueryOptions(convexApi.dashboard.listPatients, {})
  ];
}
