import { api as convexApi } from '@/lib/convex/api';
import { queryClient } from '@/lib/convex/client';
import {
  branchListPageQuery,
  queries as branchQueries
} from '@/lib/convex/data/branches/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { familyListPageQuery } from '@/lib/convex/data/families/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { patientListPageQuery } from '@/lib/convex/data/patients/queries';
import { queries as reportsQueries } from '@/lib/convex/data/reports/queries';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { StaffContextResponse } from '@/lib/convex/data/staff/types';
import { stockListPageQuery } from '@/lib/convex/data/stock/queries';
import { queries as treasuryQueries } from '@/lib/convex/data/treasury/queries';
import { treatmentListPageQuery } from '@/lib/convex/data/treatments';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import {
  isAppWarmupPath,
  normalizeAppWarmupPath
} from '@/lib/convex/data/warmup/app-warmup-paths';
import type { WarmupQuerySpec } from '@/lib/convex/data/warmup/prefetch-query-specs';
import { asConvexId } from '@/lib/convex/ids';
import { convexQueryOptions } from '@/lib/convex/query-options';
import {
  getReservationsBranchesListParams,
  getReservationsDentistsSummaryParams,
  getReservationsInitialVisitListParams,
  getReservationsPatientsListParams,
  getReservationsPatientsSummaryParams
} from '@naab/shared/warmup-reservations';
import { floorTimestampToIntervalMs } from '@/utils/common/floor-timestamp-to-interval';
import { getPatientActivityReferenceTimestampMs } from '@/utils/common/patient-activity-filter';

const DEFAULT_TABLE_PAGE = 1;
const DEFAULT_TABLE_PAGE_SIZE = 10;
const FAMILIES_CONVEX_MAX_LIMIT = 100;
const LOCAL_MONTH_REFERENCE_DAY = 15;
const LOCAL_MONTH_REFERENCE_HOUR = 12;
const MINUTES_TO_MS = 60 * 1000;

function buildPatientListArgs(nowMs: number) {
  return {
    page: DEFAULT_TABLE_PAGE,
    limit: DEFAULT_TABLE_PAGE_SIZE,
    referenceTimestamp: getPatientActivityReferenceTimestampMs(nowMs)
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

function asWarmupSpecs(specs: readonly object[]): WarmupQuerySpec[] {
  return specs as WarmupQuerySpec[];
}

function buildTreatmentsWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(treatmentListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: DEFAULT_TABLE_PAGE_SIZE
    }),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'treatments' })
  ]);
}

function buildPatientsWarmupSpecs(nowMs: number): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(patientListPageQuery, buildPatientListArgs(nowMs)),
    convexQueryOptions(convexApi.savedFilters.list, { feature: 'patients' })
  ]);
}

function buildBranchesWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    convexQueryOptions(branchListPageQuery, {
      page: DEFAULT_TABLE_PAGE,
      limit: DEFAULT_TABLE_PAGE_SIZE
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

function getLinkedDentistIdFromCache(): string | null {
  const staffContext = queryClient.getQueryData<StaffContextResponse | undefined>(
    staffQueries.context(undefined, true).queryKey
  );

  return staffContext?.dentistId ?? null;
}

function buildReservationsWarmupSpecs(
  nowMs: number,
  linkedDentistId: string | null
): WarmupQuerySpec[] {
  return asWarmupSpecs([
    visitQueries.list(getReservationsInitialVisitListParams(nowMs)),
    dentistQueries.summary(
      getReservationsDentistsSummaryParams(linkedDentistId)
    ),
    patientQueries.list(getReservationsPatientsListParams()),
    patientQueries.summary(getReservationsPatientsSummaryParams()),
    branchQueries.list(getReservationsBranchesListParams())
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
    convexQueryOptions(convexApi.branches.list, {}),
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
      return buildReservationsWarmupSpecs(nowMs, getLinkedDentistIdFromCache());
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
