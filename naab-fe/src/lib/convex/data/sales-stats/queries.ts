import { api as convexApi } from '@/lib/convex/api';
import type { GetSalesStatsQueryParams } from '@/lib/convex/data/sales-stats/types';
import { makeConvexQuery } from '@/lib/convex/query-options';

const MINUTES_TO_MS = 60 * 1000;
const LOCAL_MONTH_REFERENCE_DAY = 15;
const LOCAL_MONTH_REFERENCE_HOUR = 12;

export const queries = {
  stats: makeConvexQuery(convexApi.dashboard.getSalesStats)
};

export const toSalesStatsRequestArgs = queries.stats.args;

export function getSalesStatsQueryParams(
  nowMs = Date.now()
): GetSalesStatsQueryParams {
  const timezoneOffsetMinutes = new Date(nowMs).getTimezoneOffset();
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
      0
    ) +
    timezoneOffsetMinutes * MINUTES_TO_MS;

  return {
    referenceTimestamp,
    timezoneOffsetMinutes
  };
}

export function salesStatsQueryOptions(
  params: GetSalesStatsQueryParams,
  enabled = true
) {
  return queries.stats(params, enabled);
}
