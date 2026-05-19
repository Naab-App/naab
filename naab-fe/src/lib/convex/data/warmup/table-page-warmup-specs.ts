import { api as convexApi } from '@/lib/convex/api';
import {
  branchListPageQuery,
  queries as branchQueries
} from '@/lib/convex/data/branches/queries';
import { familyListPageQuery } from '@/lib/convex/data/families/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import { patientListPageQuery } from '@/lib/convex/data/patients/queries';
import { queries as reportsQueries } from '@/lib/convex/data/reports/queries';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import {
  stockListPageQuery,
  queries as stockQueries
} from '@/lib/convex/data/stock/queries';
import { queries as treasuryQueries } from '@/lib/convex/data/treasury/queries';
import { treatmentListPageQuery } from '@/lib/convex/data/treatments';
import { asConvexId } from '@/lib/convex/ids';
import { convexQueryOptions } from '@/lib/convex/query-options';
import {
  isAppWarmupPath,
  normalizeAppWarmupPath
} from '@/lib/convex/data/warmup/app-warmup-paths';
import type { WarmupQuerySpec } from '@/lib/convex/data/warmup/prefetch-query-specs';
import { floorTimestampToIntervalMs } from '@/utils/common/floor-timestamp-to-interval';
import { getPatientActivityReferenceTimestampMs } from '@/utils/common/patient-activity-filter';

const DEFAULT_TABLE_PAGE = 1;
const DEFAULT_TABLE_PAGE_SIZE = 10;
const FAMILIES_CONVEX_MAX_LIMIT = 100;
const RESERVATION_VISIT_RANGE_PAST_DAYS = 7;
const RESERVATION_VISIT_RANGE_FUTURE_DAYS = 30;
const LOCAL_MONTH_REFERENCE_DAY = 15;
const LOCAL_MONTH_REFERENCE_HOUR = 12;
const MINUTES_TO_MS = 60 * 1000;

function buildPatientListArgs(nowMs: number) {
  return {
    page: DEFAULT_TABLE_PAGE,
    limit: DEFAULT_TABLE_PAGE_SIZE,
    includeInactive: true,
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs)
  };
}

function buildPatientSourceArgs(nowMs: number) {
  return {
    includeInactive: true,
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs),
    limit: 1
  };
}

function getVisitRangeForSearch(nowMs: number = Date.now()) {
  const baseDate = new Date(nowMs);
  baseDate.setHours(0, 0, 0, 0);

  const start = new Date(baseDate);
  start.setDate(start.getDate() - RESERVATION_VISIT_RANGE_PAST_DAYS);

  const end = new Date(baseDate);
  end.setDate(end.getDate() + RESERVATION_VISIT_RANGE_FUTURE_DAYS);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    sortBy: 'scheduledAt' as const,
    sortOrder: 'asc' as const
  };
}

function getSalesStatsQueryParams(nowMs: number) {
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

function getDashboardTodayVisitsParams(nowMs: number) {
  const timezoneOffsetMinutes = new Date(nowMs).getTimezoneOffset();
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

function dedupeWarmupSpecs(specs: WarmupQuerySpec[]): WarmupQuerySpec[] {
  const seen = new Set<string>();
  const deduped: WarmupQuerySpec[] = [];

  for (const spec of specs) {
    const key = JSON.stringify(spec.queryKey);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(spec);
  }

  return deduped;
}

function asWarmupSpecs(specs: readonly object[]): WarmupQuerySpec[] {
  return specs as WarmupQuerySpec[];
}

function buildTreatmentsWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(treatmentListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: DEFAULT_TABLE_PAGE_SIZE
    }),
    convexQueryOptions(treatmentListPageQuery, { limit: 1 }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'treatments' })
  ]);
}

function buildPatientsWarmupSpecs(nowMs: number): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(patientListPageQuery, buildPatientListArgs(nowMs)),
    convexQueryOptions(patientListPageQuery, buildPatientSourceArgs(nowMs)),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'patients' })
  ]);
}

function buildBranchesWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(branchListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: DEFAULT_TABLE_PAGE_SIZE,
      includeInactive: true
    }),
    branchQueries.list({
      includeInactive: true,
      limit: 1
    }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'branches' })
  ]);
}

function buildFamiliesWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(familyListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc'
    }),
    convexQueryOptions(familyListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: 1,
      sortOrder: 'asc'
    }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'families' })
  ]);
}

function buildAllergiesWarmupSpecs(activeClinicId: string): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(convexApi.allergies.list, {
      clinicId: asConvexId('clinics', activeClinicId)
    }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'allergies' })
  ]);
}

function buildStockWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(stockListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: DEFAULT_TABLE_PAGE_SIZE
    }),
    convexQueryOptions(stockListPageQuery, { limit: 1 }),
    stockQueries.list({ limit: 1 }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'stock' })
  ]);
}

function buildMedicinesWarmupSpecs(activeClinicId: string): WarmupQuerySpec[] {
  return asWarmupSpecs([medicineQueries.list({ clinicId: activeClinicId })]);
}

function buildSalesWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    invoiceQueries.list({}),
    invoiceQueries.list({ limit: 1 }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'sales' })
  ]);
}

function buildStaffWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    staffQueries.list({}),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'staff' })
  ]);
}

function buildReportsWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    reportsQueries.list(undefined),
    reportsQueries.list({ limit: 1 }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'reports' })
  ]);
}

function buildTreasuryWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    treasuryQueries.summary({}),
    treasuryQueries.summary(undefined)
  ]);
}

function buildReservationsWarmupSpecs(nowMs: number): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(
      convexApi.visits.listDetailed,
      getVisitRangeForSearch(nowMs)
    ),
    convexQueryOptions(convexApi.dentists.summary, {
      page: 1,
      limit: 200
    }),
    convexQueryOptions(convexApi.patients.list, {
      page: 1,
      limit: 500
    }),
    convexQueryOptions(convexApi.branches.listPage, { isActive: true })
  ]);
}

function buildClinicWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(convexApi.clinicOverview.getDentistInformation, {}),
    convexQueryOptions(convexApi.clinicOverview.getFinancialSummary, {}),
    convexQueryOptions(convexApi.clinicOverview.listFinancialExpenses, {
      limit: 1
    })
  ]);
}

function buildSettingsWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(convexApi.settings.getBackendVersion, {}),
    convexQueryOptions(convexApi.branches.list, { includeInactive: true }),
    convexQueryOptions(convexApi.subscriptions.getForActiveClinic, {}),
    convexQueryOptions(convexApi.subscriptions.getPlans, {})
  ]);
}

function buildDashboardTableWarmupSpecs(nowMs: number): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(convexApi.dashboard.getKpiStats, {}),
    convexQueryOptions(convexApi.dashboard.listPatients, {}),
    convexQueryOptions(convexApi.dashboard.getCashFlow, {
      period: 'weekly',
      referenceTimestamp: floorTimestampToIntervalMs(nowMs)
    }),
    convexQueryOptions(convexApi.dashboard.getPopularTreatments, {}),
    convexQueryOptions(convexApi.dashboard.getStockOverviewForActiveClinic, {}),
    convexQueryOptions(
      convexApi.dashboard.getTodayVisits,
      getDashboardTodayVisitsParams(nowMs)
    ),
    convexQueryOptions(
      convexApi.dashboard.getSalesStats,
      getSalesStatsQueryParams(nowMs)
    )
  ]);
}

/**
 * Query options for a single app route. Args mirror each table page's default
 * mount state so TanStack keys match on navigate.
 */
export function buildWarmupQuerySpecsForPath(
  pathname: string,
  activeClinicId: string
): WarmupQuerySpec[] {
  const path = normalizeAppWarmupPath(pathname);
  const nowMs = Date.now();

  if (!isAppWarmupPath(path)) {
    return [];
  }

  switch (path) {
    case '/treatments':
      return buildTreatmentsWarmupSpecs();
    case '/patients':
      return buildPatientsWarmupSpecs(nowMs);
    case '/branches':
      return buildBranchesWarmupSpecs();
    case '/families':
      return buildFamiliesWarmupSpecs();
    case '/allergies':
      return buildAllergiesWarmupSpecs(activeClinicId);
    case '/stock':
    case '/stock/new':
      return buildStockWarmupSpecs();
    case '/medicines':
      return buildMedicinesWarmupSpecs(activeClinicId);
    case '/sales':
      return buildSalesWarmupSpecs();
    case '/staff':
      return buildStaffWarmupSpecs();
    case '/reports':
      return buildReportsWarmupSpecs();
    case '/treasury':
      return buildTreasuryWarmupSpecs();
    case '/reservations':
    case '/schedule':
      return buildReservationsWarmupSpecs(nowMs);
    case '/clinic':
      return buildClinicWarmupSpecs();
    case '/settings':
      return buildSettingsWarmupSpecs();
    case '/':
    case '/dashboard':
      return buildDashboardTableWarmupSpecs(nowMs);
    case '/profile':
      return [];
    default:
      return [];
  }
}

/**
 * Query options for idle cache warmup across all table routes.
 */
export function buildAppTableWarmupQuerySpecs(
  activeClinicId: string
): WarmupQuerySpec[] {
  const paths = [
    '/treatments',
    '/patients',
    '/branches',
    '/families',
    '/allergies',
    '/stock',
    '/medicines',
    '/sales',
    '/staff',
    '/reports',
    '/treasury',
    '/reservations',
    '/schedule',
    '/clinic',
    '/settings',
    '/',
    '/dashboard'
  ] as const;

  return dedupeWarmupSpecs(
    paths.flatMap((path) => buildWarmupQuerySpecsForPath(path, activeClinicId))
  );
}
