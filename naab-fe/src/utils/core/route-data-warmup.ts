import { queryClient } from '@/lib/convex/client';
import { queries as adminUsersQueries } from '@/lib/convex/data/admin-users/queries';
import type { GetAdminUsersQueryParams } from '@/lib/convex/data/admin-users/types';
import type { GetAllergiesQueryParams } from '@/lib/convex/data/allergies';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type { GetBranchesQueryParams } from '@/lib/convex/data/branches';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import type { BranchListResponse } from '@/lib/convex/data/branches/types';
import type { GetClinicFinancialExpensesQueryParams } from '@/lib/convex/data/clinic';
import { queries as clinicOverviewQueries } from '@/lib/convex/data/clinic/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import {
  queries as dashboardQueries,
  getCashFlowReferenceTimestampMs
} from '@/lib/convex/data/dashboard';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import type { GetFamiliesQueryParams } from '@/lib/convex/data/families';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import type { FamilyResponse } from '@/lib/convex/data/families/types';
import type { GetInvoicesQueryParams } from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type { GetMedicinesQueryParams } from '@/lib/convex/data/medicines';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import type { GetPatientsQueryParams } from '@/lib/convex/data/patients';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type { PatientResponse } from '@/lib/convex/data/patients/types';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import type { GetExportJobsQueryParams } from '@/lib/convex/data/reports';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import {
  getSalesStatsQueryParams,
  queries as salesStatsQueries
} from '@/lib/convex/data/sales-stats';
import { queries as settingsQueries } from '@/lib/convex/data/settings';
import type { GetStaffMembersQueryParams } from '@/lib/convex/data/staff';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { GetStockItemsQueryParams } from '@/lib/convex/data/stock';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { queries as subscriptionQueries } from '@/lib/convex/data/subscriptions/queries';
import type { GetTreasurySummaryQueryParams } from '@/lib/convex/data/treasury';
import { queries as treasuryQueries } from '@/lib/convex/data/treasury/queries';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';
import type { GetTreatmentsQueryParams } from '@/lib/convex/data/treatments';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import { queries as userPreferenceQueries } from '@/lib/convex/data/user-preferences/queries';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { isRefreshableConvexQueryKey } from '@/lib/convex/query-keys';
import { GC_TIME } from '@/lib/convex/query-timing';
import { ADMIN_USERS_TAB_VALUES } from '@/schemas/routes/_admin/users';
import type { FetchQueryOptions, QueryKey } from '@tanstack/react-query';
import type { AnyRouter } from '@tanstack/react-router';
import { getSingleBranchModeBranch } from '@/hooks/common/default-branch';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';
import { getAdminUsersReferenceTimestampMs } from '@/utils/common/admin-users-reference-timestamp';
import {
  combineSerializedBackendFilters,
  serializeBackendRuleFilter,
  serializeFilterForBackend
} from '@/utils/common/filter-serializer';
import { decodeFiltersFromUrl } from '@/utils/common/filter-url';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  PATIENT_ACTIVITY_FILTER_VALUES,
  type PatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';
import { isDataWarmupShellRouterActive } from '@/utils/core/route-match';

type SearchRecord = Record<string, unknown>;
type WarmupQueryOptions = FetchQueryOptions<unknown, Error, unknown, QueryKey>;
type MaybePromise<T> = T | Promise<T>;
type MedicineWarmupParams = GetMedicinesQueryParams & { clinicId: string };

export type StaticRouteDataWarmupPath =
  | '/'
  | '/allergies'
  | '/branches'
  | '/clinic'
  | '/dashboard'
  | '/families'
  | '/medicines'
  | '/patients'
  | '/profile'
  | '/reports'
  | '/reservations'
  | '/sales'
  | '/schedule'
  | '/settings'
  | '/staff'
  | '/stock'
  | '/stock/new'
  | '/treasury'
  | '/treatments'
  | '/users';

interface RouteDataWarmupContext {
  path: StaticRouteDataWarmupPath;
  search: SearchRecord;
}

interface RouteDataWarmupEntry {
  path: StaticRouteDataWarmupPath;
  getQueries: (
    context: RouteDataWarmupContext
  ) => MaybePromise<WarmupQueryOptions[]>;
}

type IdleCapableWindow = Window &
  typeof globalThis & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number }
    ) => number;
  };

type NavigatorWithConnection = Navigator & {
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
  };
};

const ROUTE_DATA_WARMUP_IDLE_TIMEOUT_MS = 5_000;
const ROUTE_DATA_WARMUP_FALLBACK_DELAY_MS = 1_500;
const ROUTE_DATA_WARMUP_PAUSE_DELAY_MS = 1_000;
const ROUTE_DATA_WARMUP_GC_TIME_MS = GC_TIME.DEFAULT;
const ROUTE_DATA_WARMUP_CONCURRENCY = 2;
const DASHBOARD_PATIENTS_PAGE_SIZE = 10;
const RESERVATION_VISIT_RANGE_PAST_DAYS = 7;
const RESERVATION_VISIT_RANGE_FUTURE_DAYS = 30;

const STATIC_ROUTE_DATA_WARMUP_PATHS = [
  '/',
  '/dashboard',
  '/patients',
  '/reservations',
  '/sales',
  '/stock',
  '/stock/new',
  '/families',
  '/branches',
  '/schedule',
  '/staff',
  '/clinic',
  '/treasury',
  '/reports',
  '/treatments',
  '/medicines',
  '/allergies',
  '/settings',
  '/users',
  '/profile'
] as const satisfies readonly StaticRouteDataWarmupPath[];

const STATIC_ROUTE_DATA_WARMUP_PATH_SET = new Set<string>(
  STATIC_ROUTE_DATA_WARMUP_PATHS
);

export interface RouteDataWarmupStartOptions {
  includeSuperAdminWarmupRoutes?: boolean;
}

let routeDataWarmupStartOptions: RouteDataWarmupStartOptions = {};

let activeRouteDataWarmupKey: string | null = null;
let activeRouteDataWarmupRunId = 0;
let startedRouteDataWarmupKey: string | null = null;
let requestedRouteDataWarmupKeys = new Set<string>();

function isActiveRouteDataWarmupRun(runId: number, warmupKey: string): boolean {
  return (
    activeRouteDataWarmupRunId === runId &&
    activeRouteDataWarmupKey === warmupKey
  );
}

export function resetRouteDataWarmup(): void {
  activeRouteDataWarmupRunId += 1;
  activeRouteDataWarmupKey = null;
  startedRouteDataWarmupKey = null;
  requestedRouteDataWarmupKeys = new Set<string>();
  routeDataWarmupStartOptions = {};
}

function asWarmupQueryOptions(options: unknown): WarmupQueryOptions {
  return options as WarmupQueryOptions;
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function pickEnum<const TValue extends string>(
  value: unknown,
  values: readonly TValue[],
  fallback: TValue
): TValue {
  return typeof value === 'string' && values.includes(value as TValue)
    ? (value as TValue)
    : fallback;
}

function getSerializedFilterFromSearch(
  search: SearchRecord
): string | undefined {
  const filters = pickString(search.filters);
  if (!filters) {
    return undefined;
  }

  const decoded = decodeFiltersFromUrl(filters);

  return decoded ? serializeFilterForBackend(decoded) : undefined;
}

function withFilter<TParams extends object>(
  params: TParams,
  filter: string | undefined
): TParams {
  return (filter ? { ...params, filter } : params) as TParams;
}

function patientTabToParams(
  tab: PatientActivityFilter
): Partial<GetPatientsQueryParams> {
  if (tab !== DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return { includeInactive: true, activityFilter: tab };
  }

  return { includeInactive: true };
}

function buildPatientListParams(search: SearchRecord): GetPatientsQueryParams {
  const tab = pickEnum(
    search.tab,
    PATIENT_ACTIVITY_FILTER_VALUES,
    DEFAULT_PATIENT_ACTIVITY_FILTER
  );
  const filter = getSerializedFilterFromSearch(search);

  return withFilter(
    {
      ...patientTabToParams(tab),
      referenceTimestamp: getPatientActivityReferenceTimestampMs()
    },
    filter
  );
}

function buildBranchListParams(search: SearchRecord): GetBranchesQueryParams {
  const tab = pickEnum(search.tab, ['all', 'active', 'inactive'], 'all');
  const params: GetBranchesQueryParams =
    tab === 'active'
      ? { includeInactive: true, isActive: true }
      : tab === 'inactive'
        ? { includeInactive: true, isActive: false }
        : { includeInactive: true };

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildFamilyListParams(search: SearchRecord): GetFamiliesQueryParams {
  const tab = pickEnum(
    search.tab,
    ['all', 'outstanding', 'upcoming', 'noMembers'],
    'all'
  );
  const tabFilter =
    tab === 'outstanding'
      ? serializeBackendRuleFilter({
          field: 'familyTotalUnpaid',
          operator: 'gt',
          value: 0
        })
      : tab === 'upcoming'
        ? serializeBackendRuleFilter({
            field: 'upcomingVisitCount',
            operator: 'gt',
            value: 0
          })
        : tab === 'noMembers'
          ? serializeBackendRuleFilter({
              field: 'memberCount',
              operator: 'eq',
              value: 0
            })
          : undefined;
  const filter = combineSerializedBackendFilters([
    getSerializedFilterFromSearch(search),
    tabFilter
  ]);

  return withFilter(
    {
      page: 1,
      limit: 100,
      sortOrder: 'asc'
    },
    filter
  );
}

function buildAllergyListParams(
  search: SearchRecord,
  clinicId: string
): GetAllergiesQueryParams {
  const tab = pickEnum(search.tab, ['all', 'danger', 'normal'], 'all');
  const params: GetAllergiesQueryParams =
    tab === 'all' ? { clinicId } : { clinicId, dangerLevel: tab };

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildTreatmentListParams(
  search: SearchRecord
): GetTreatmentsQueryParams {
  const tab = pickEnum(search.tab, ['all', 'active', 'inactive'], 'all');
  const params: GetTreatmentsQueryParams =
    tab === 'active'
      ? { isActive: true }
      : tab === 'inactive'
        ? { isActive: false }
        : {};

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildStockListParams(search: SearchRecord): GetStockItemsQueryParams {
  const tab = pickEnum(
    search.tab,
    ['all', 'in_stock', 'low_stock', 'out_of_stock'],
    'all'
  );
  const branchId = pickString(search.branchId);
  const params: GetStockItemsQueryParams = {};

  if (tab !== 'all') {
    params.status = tab;
  }
  if (branchId && branchId !== ALL_BRANCH_STOCK_SCOPE_VALUE) {
    params.branchId = branchId;
  }

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function resolveDefaultStockBranchScope(
  branches: ReadonlyArray<{ id: string; isMain?: boolean | null }>,
  clinicId: string
): string {
  const single = getSingleBranchModeBranch(branches);
  if (single) {
    return single.id;
  }
  const preference =
    (clinicId
      ? useStockBranchScopeStore.getState().scopesByClinicId[clinicId]
      : undefined) ?? ALL_BRANCH_STOCK_SCOPE_VALUE;
  if (
    preference !== ALL_BRANCH_STOCK_SCOPE_VALUE &&
    branches.some((branch) => branch.id === preference)
  ) {
    return preference;
  }

  return ALL_BRANCH_STOCK_SCOPE_VALUE;
}

function buildStockWarmupSearch(
  branches: ReadonlyArray<{ id: string; isMain?: boolean | null }>,
  clinicId: string,
  urlSearch: SearchRecord
): SearchRecord {
  if (pickString(urlSearch.branchId)) {
    return urlSearch;
  }
  if (!clinicId || branches.length === 0) {
    return urlSearch;
  }
  const scope = resolveDefaultStockBranchScope(branches, clinicId);
  if (scope === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return urlSearch;
  }

  return { ...urlSearch, branchId: scope };
}

async function getStockRouteDataWarmupQueries(
  context: RouteDataWarmupContext
): Promise<WarmupQueryOptions[]> {
  const branchOptions = asWarmupQueryOptions(
    branchQueries.list({ isActive: true })
  );
  if (!hasCachedWarmupQueryData(branchOptions.queryKey)) {
    await fetchWarmupQuery(branchOptions);
  }

  const branches =
    queryClient.getQueryData<BranchListResponse>(branchOptions.queryKey)
      ?.data ?? [];

  const clinicId = (await getActiveClinicIdForWarmup()) ?? '';
  const warmupSearch = buildStockWarmupSearch(
    branches,
    clinicId,
    context.search
  );

  return [
    asWarmupQueryOptions(branchQueries.list({ isActive: true })),
    asWarmupQueryOptions(stockQueries.list(buildStockListParams(warmupSearch))),
    asWarmupQueryOptions(stockQueries.list({ limit: 1 }))
  ];
}

function buildInvoiceListParams(search: SearchRecord): GetInvoicesQueryParams {
  const tab = pickEnum(
    search.tab,
    ['all', 'pending', 'partial', 'paid'],
    'all'
  );
  const params: GetInvoicesQueryParams = tab === 'all' ? {} : { status: tab };

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildReportListParams(search: SearchRecord): GetExportJobsQueryParams {
  const tab = pickEnum(
    search.tab,
    ['all', 'payments', 'invoices', 'expenses'],
    'all'
  );
  const params: GetExportJobsQueryParams =
    tab === 'all' ? {} : { entityType: tab };

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildStaffListParams(
  search: SearchRecord
): GetStaffMembersQueryParams {
  const tab = pickEnum(
    search.tab,
    ['all', 'owner', 'admin', 'dentist', 'receptionist', 'member'],
    'all'
  );
  const params: GetStaffMembersQueryParams = {};

  if (tab !== 'all') {
    params.role = tab;
  }

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildAdminUsersListParams(
  search: SearchRecord,
  referenceTimestamp: number
): GetAdminUsersQueryParams {
  const tab = pickEnum(search.tab, ADMIN_USERS_TAB_VALUES, 'all');
  const tabParams =
    tab === 'old'
      ? { ageGroup: 'old' as const, includeArchived: true }
      : tab === 'new'
        ? { ageGroup: 'new' as const, includeArchived: true }
        : { includeArchived: true };
  const params: GetAdminUsersQueryParams = {
    ...tabParams,
    referenceTimestamp
  };

  return withFilter(params, getSerializedFilterFromSearch(search));
}

function buildTreasurySummaryParams(
  search: SearchRecord
): GetTreasurySummaryQueryParams | undefined {
  const tab = pickEnum(
    search.tab,
    ['top-doctors', 'transactions'],
    'top-doctors'
  );
  const filter = getSerializedFilterFromSearch(search);

  if (!filter) {
    return undefined;
  }

  return tab === 'top-doctors' || tab === 'transactions'
    ? { filter }
    : undefined;
}

function buildClinicExpenseParams(
  search: SearchRecord
): GetClinicFinancialExpensesQueryParams {
  return withFilter({ limit: 10 }, getSerializedFilterFromSearch(search));
}

function getCalendarDateFromSearch(search: SearchRecord): Date {
  const value = pickString(search.date);
  if (!value) {
    return new Date();
  }

  const [yearPart, monthPart, dayPart] = value.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);
  const date = new Date(year, month - 1, day);

  return Number.isFinite(date.getTime()) ? date : new Date();
}

function getVisitRangeForSearch(search: SearchRecord): {
  start: string;
  end: string;
  sortBy: 'scheduledAt';
  sortOrder: 'asc';
} {
  const baseDate = getCalendarDateFromSearch(search);
  baseDate.setHours(0, 0, 0, 0);

  const start = new Date(baseDate);
  start.setDate(start.getDate() - RESERVATION_VISIT_RANGE_PAST_DAYS);

  const end = new Date(baseDate);
  end.setDate(end.getDate() + RESERVATION_VISIT_RANGE_FUTURE_DAYS);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    sortBy: 'scheduledAt',
    sortOrder: 'asc'
  };
}

function getTodayVisitsReferenceTimestampMs(
  nowMs: number,
  timezoneOffsetMinutes: number
): number {
  const localNow = nowMs - timezoneOffsetMinutes * 60 * 1000;
  const localDate = new Date(localNow);

  return (
    Date.UTC(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate(),
      12,
      0,
      0,
      0
    ) +
    timezoneOffsetMinutes * 60 * 1000
  );
}

async function fetchWarmupQuery(options: WarmupQueryOptions): Promise<unknown> {
  if (!isRefreshableConvexQueryKey(options.queryKey)) {
    return undefined;
  }

  if (hasCachedWarmupQueryData(options.queryKey)) {
    return queryClient.getQueryData(options.queryKey);
  }

  return await queryClient.fetchQuery({
    ...options,
    staleTime: 0,
    gcTime: ROUTE_DATA_WARMUP_GC_TIME_MS
  });
}

function hasCachedWarmupQueryData(queryKey: QueryKey): boolean {
  return queryClient.getQueryState(queryKey)?.status === 'success';
}

export async function ensureRouteQueryData<TData = unknown>(
  options: WarmupQueryOptions
): Promise<TData | undefined> {
  if (!isRefreshableConvexQueryKey(options.queryKey)) {
    return undefined;
  }

  if (hasCachedWarmupQueryData(options.queryKey)) {
    return queryClient.getQueryData<TData>(options.queryKey);
  }

  return (await queryClient.fetchQuery({
    ...options,
    staleTime: Infinity,
    gcTime: ROUTE_DATA_WARMUP_GC_TIME_MS
  })) as TData;
}

async function getActiveClinicIdForWarmup(): Promise<string | null> {
  const activeClinicOptions = asWarmupQueryOptions(clinicQueries.active());
  const cachedActiveClinic = queryClient.getQueryData<ActiveClinicResponse>(
    activeClinicOptions.queryKey
  );
  if (cachedActiveClinic?.id) {
    return cachedActiveClinic.id;
  }

  try {
    const activeClinic = (await fetchWarmupQuery(
      activeClinicOptions
    )) as ActiveClinicResponse;

    return activeClinic?.id ?? cachedActiveClinic?.id ?? null;
  } catch {
    return cachedActiveClinic?.id ?? null;
  }
}

function dedupeQueries(options: WarmupQueryOptions[]): WarmupQueryOptions[] {
  const seen = new Set<string>();
  const deduped: WarmupQueryOptions[] = [];

  for (const option of options) {
    if (!isRefreshableConvexQueryKey(option.queryKey)) {
      continue;
    }

    const key = JSON.stringify(option.queryKey);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(option);
  }

  return deduped;
}

async function getAllergyQueries(
  search: SearchRecord
): Promise<WarmupQueryOptions[]> {
  const clinicId = await getActiveClinicIdForWarmup();
  if (!clinicId) {
    return [];
  }

  return [
    asWarmupQueryOptions(
      allergyQueries.list(buildAllergyListParams(search, clinicId))
    ),
    asWarmupQueryOptions(allergyQueries.list({ clinicId }))
  ];
}

async function getMedicineQueries(
  search: SearchRecord
): Promise<WarmupQueryOptions[]> {
  const clinicId = await getActiveClinicIdForWarmup();
  if (!clinicId) {
    return [];
  }

  const params: MedicineWarmupParams = {
    clinicId,
    filter: getSerializedFilterFromSearch(search),
    tab:
      pickEnum(search.tab, ['all', 'recently'], 'all') === 'recently'
        ? 'recently'
        : undefined
  };

  return [
    asWarmupQueryOptions(medicineQueries.list(params)),
    asWarmupQueryOptions(medicineQueries.list({ clinicId })),
    asWarmupQueryOptions(medicineQueries.suggestions({ clinicId }))
  ];
}

function getDashboardQueries(): WarmupQueryOptions[] {
  const now = Date.now();
  const timezoneOffsetMinutes = new Date(now).getTimezoneOffset();
  const cashFlowReferenceTimestamp = getCashFlowReferenceTimestampMs(now);

  return [
    asWarmupQueryOptions(dashboardQueries.kpiStats()),
    asWarmupQueryOptions(
      dashboardQueries.cashFlow({
        period: 'weekly',
        referenceTimestamp: cashFlowReferenceTimestamp
      })
    ),
    asWarmupQueryOptions(dashboardQueries.popularTreatments()),
    asWarmupQueryOptions(dashboardQueries.stockOverview()),
    asWarmupQueryOptions(
      dashboardQueries.todayVisits({
        referenceTimestamp: getTodayVisitsReferenceTimestampMs(
          now,
          timezoneOffsetMinutes
        ),
        timezoneOffsetMinutes
      })
    ),
    asWarmupQueryOptions(
      dashboardQueries.patients({
        sortBy: 'createdAt',
        sortOrder: 'desc',
        referenceTimestamp: cashFlowReferenceTimestamp,
        paginationOpts: {
          numItems: DASHBOARD_PATIENTS_PAGE_SIZE,
          cursor: null
        }
      })
    )
  ];
}

function getScheduleQueries(search: SearchRecord): WarmupQueryOptions[] {
  return [
    asWarmupQueryOptions(branchQueries.list({ isActive: true })),
    asWarmupQueryOptions(visitQueries.list(getVisitRangeForSearch(search)))
  ];
}

function getReservationQueries(search: SearchRecord): WarmupQueryOptions[] {
  const dentistId = pickString(search.dentistId);

  return [
    asWarmupQueryOptions(visitQueries.list(getVisitRangeForSearch(search))),
    asWarmupQueryOptions(
      dentistQueries.summary({
        page: 1,
        limit: 200,
        mustInclude: dentistId
      })
    ),
    asWarmupQueryOptions(patientQueries.list({ page: 1, limit: 500 }))
  ];
}

function getClinicQueries(search: SearchRecord): WarmupQueryOptions[] {
  const tab = pickEnum(
    search.tab,
    ['top-doctors', 'transactions', 'expenses'],
    'top-doctors'
  );
  const filter = getSerializedFilterFromSearch(search);

  return [
    asWarmupQueryOptions(
      clinicOverviewQueries.dentistInformation(
        tab === 'top-doctors' && filter ? { filter } : undefined
      )
    ),
    asWarmupQueryOptions(
      clinicOverviewQueries.financialSummary(
        tab === 'transactions' && filter ? { filter } : undefined
      )
    ),
    asWarmupQueryOptions(
      clinicOverviewQueries.financialExpenses(
        tab === 'expenses' ? buildClinicExpenseParams(search) : { limit: 1 }
      )
    )
  ];
}

async function getSettingsQueries(): Promise<WarmupQueryOptions[]> {
  const clinicId = await getActiveClinicIdForWarmup();

  return [
    asWarmupQueryOptions(settingsQueries.backendVersion()),
    asWarmupQueryOptions(branchQueries.collection({ includeInactive: true })),
    asWarmupQueryOptions(clinicQueries.eligibleOwners()),
    asWarmupQueryOptions(subscriptionQueries.active()),
    ...(clinicId
      ? [asWarmupQueryOptions(subscriptionQueries.plans({ clinicId }))]
      : [])
  ];
}

const ROUTE_DATA_WARMUP_ENTRIES: RouteDataWarmupEntry[] = [
  {
    path: '/',
    getQueries: getDashboardQueries
  },
  {
    path: '/dashboard',
    getQueries: getDashboardQueries
  },
  {
    path: '/patients',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(patientQueries.list(buildPatientListParams(search))),
      asWarmupQueryOptions(
        patientQueries.list({
          includeInactive: true,
          referenceTimestamp: getPatientActivityReferenceTimestampMs(),
          limit: 1
        })
      )
    ]
  },
  {
    path: '/reservations',
    getQueries: ({ search }) => getReservationQueries(search)
  },
  {
    path: '/sales',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(invoiceQueries.list(buildInvoiceListParams(search))),
      asWarmupQueryOptions(invoiceQueries.list({ limit: 1 })),
      asWarmupQueryOptions(salesStatsQueries.stats(getSalesStatsQueryParams()))
    ]
  },
  {
    path: '/stock',
    getQueries: getStockRouteDataWarmupQueries
  },
  {
    path: '/stock/new',
    getQueries: () => [asWarmupQueryOptions(branchQueries.list())]
  },
  {
    path: '/families',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(familyQueries.list(buildFamilyListParams(search))),
      asWarmupQueryOptions(
        familyQueries.list({
          page: 1,
          limit: 1,
          sortOrder: 'asc'
        })
      )
    ]
  },
  {
    path: '/branches',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(branchQueries.list(buildBranchListParams(search))),
      asWarmupQueryOptions(
        branchQueries.list({ includeInactive: true, limit: 1 })
      ),
      asWarmupQueryOptions(branchQueries.collection({ includeInactive: true }))
    ]
  },
  {
    path: '/schedule',
    getQueries: ({ search }) => getScheduleQueries(search)
  },
  {
    path: '/staff',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(staffQueries.list(buildStaffListParams(search))),
      asWarmupQueryOptions(staffQueries.list({}))
    ]
  },
  {
    path: '/clinic',
    getQueries: ({ search }) => getClinicQueries(search)
  },
  {
    path: '/treasury',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(
        treasuryQueries.summary(buildTreasurySummaryParams(search))
      ),
      asWarmupQueryOptions(treasuryQueries.summary())
    ]
  },
  {
    path: '/reports',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(reportQueries.list(buildReportListParams(search))),
      asWarmupQueryOptions(reportQueries.list({ limit: 1 }))
    ]
  },
  {
    path: '/treatments',
    getQueries: ({ search }) => [
      asWarmupQueryOptions(
        treatmentQueries.list(buildTreatmentListParams(search))
      ),
      asWarmupQueryOptions(treatmentQueries.list({ limit: 1 }))
    ]
  },
  {
    path: '/medicines',
    getQueries: ({ search }) => getMedicineQueries(search)
  },
  {
    path: '/allergies',
    getQueries: ({ search }) => getAllergyQueries(search)
  },
  {
    path: '/settings',
    getQueries: getSettingsQueries
  },
  {
    path: '/users',
    getQueries: ({ search }) => {
      const referenceTimestamp = getAdminUsersReferenceTimestampMs();

      return [
        asWarmupQueryOptions(
          adminUsersQueries.list(
            buildAdminUsersListParams(search, referenceTimestamp)
          )
        ),
        asWarmupQueryOptions(
          adminUsersQueries.list({
            includeArchived: true,
            referenceTimestamp,
            limit: 1
          })
        )
      ];
    }
  },
  {
    path: '/profile',
    getQueries: () => []
  }
];

const ROUTE_DATA_WARMUP_ENTRY_BY_PATH = new Map(
  ROUTE_DATA_WARMUP_ENTRIES.map((entry) => [entry.path, entry])
);

export function getCurrentStaticRouteDataWarmupPath(
  pathname: string
): StaticRouteDataWarmupPath | undefined {
  if (STATIC_ROUTE_DATA_WARMUP_PATH_SET.has(pathname)) {
    return pathname as StaticRouteDataWarmupPath;
  }

  if (pathname.startsWith('/patients/')) {
    return '/patients';
  }
  if (pathname.startsWith('/families/')) {
    return '/families';
  }
  if (pathname.startsWith('/staff/')) {
    return '/staff';
  }
  if (pathname.startsWith('/stock/')) {
    return '/stock';
  }

  return undefined;
}

export function buildRouteDataWarmupQueue(
  currentPath?: string
): StaticRouteDataWarmupPath[] {
  const currentStaticPath = currentPath
    ? getCurrentStaticRouteDataWarmupPath(currentPath)
    : undefined;
  const queue: StaticRouteDataWarmupPath[] = [];
  const warmupPaths =
    routeDataWarmupStartOptions.includeSuperAdminWarmupRoutes === true
      ? STATIC_ROUTE_DATA_WARMUP_PATHS
      : STATIC_ROUTE_DATA_WARMUP_PATHS.filter((path) => path !== '/users');

  if (currentStaticPath) {
    queue.push(currentStaticPath);
  }

  for (const path of warmupPaths) {
    if (path !== currentStaticPath) {
      queue.push(path);
    }
  }

  return queue;
}

export async function getRouteDataWarmupQueriesForPath(
  path: StaticRouteDataWarmupPath,
  search: SearchRecord = {}
): Promise<WarmupQueryOptions[]> {
  const entry = ROUTE_DATA_WARMUP_ENTRY_BY_PATH.get(path);
  if (!entry) {
    return [];
  }

  return dedupeQueries(
    await entry.getQueries({
      path,
      search
    })
  );
}

function getProtectedAppRouteBaselineQueries(): WarmupQueryOptions[] {
  return [
    asWarmupQueryOptions(authQueries.currentUser()),
    asWarmupQueryOptions(userPreferenceQueries.current()),
    asWarmupQueryOptions(clinicQueries.active()),
    asWarmupQueryOptions(staffQueries.context()),
    asWarmupQueryOptions(subscriptionQueries.active())
  ];
}

function getAdminRouteBaselineQueries(): WarmupQueryOptions[] {
  return [
    asWarmupQueryOptions(authQueries.currentUser()),
    asWarmupQueryOptions(userPreferenceQueries.current()),
    asWarmupQueryOptions(clinicQueries.active())
  ];
}

async function ensureRouteQueriesData(
  queries: WarmupQueryOptions[]
): Promise<void> {
  const missingQueries = dedupeQueries(queries).filter(
    (query) => !hasCachedWarmupQueryData(query.queryKey)
  );
  await fetchQueriesWithConcurrencyStrict(missingQueries);
}

function getStaticRouteBaselineQueries(
  path: StaticRouteDataWarmupPath
): WarmupQueryOptions[] {
  return path === '/users'
    ? getAdminRouteBaselineQueries()
    : getProtectedAppRouteBaselineQueries();
}

export async function ensureStaticRouteDataLoaded(
  path: StaticRouteDataWarmupPath,
  search: SearchRecord = {}
): Promise<void> {
  const routeQueries = await getRouteDataWarmupQueriesForPath(path, search);

  await ensureRouteQueriesData([
    ...getStaticRouteBaselineQueries(path),
    ...routeQueries
  ]);
}

export function createStaticRouteDataLoader(path: StaticRouteDataWarmupPath) {
  return ({ deps, search }: { deps?: SearchRecord; search?: SearchRecord }) => {
    void ensureStaticRouteDataLoaded(path, deps ?? search ?? {}).catch(
      () => undefined
    );
  };
}

export function staticRouteDataLoaderDeps({
  search
}: {
  search: SearchRecord;
}): SearchRecord {
  return search;
}

export async function loadPatientDetailRouteData(
  patientId: string
): Promise<PatientResponse | null | undefined> {
  const detailQuery = asWarmupQueryOptions(patientQueries.detail(patientId));
  const patientScopedQueries: WarmupQueryOptions[] = [
    detailQuery,
    asWarmupQueryOptions(allergyQueries.patient({ patientId })),
    asWarmupQueryOptions(visitQueries.punctuality(patientId)),
    asWarmupQueryOptions(patientQueries.dentists(patientId)),
    asWarmupQueryOptions(visitQueries.list({ patientId })),
    asWarmupQueryOptions(visitQueries.list({ patientId, limit: 500 })),
    asWarmupQueryOptions(visitQueries.toothHistory(patientId)),
    asWarmupQueryOptions(invoiceQueries.list({ patientId })),
    asWarmupQueryOptions(invoiceQueries.list({ patientId, limit: 1 })),
    asWarmupQueryOptions(prescriptionQueries.list({ patientId })),
    asWarmupQueryOptions(patientAttachmentQueries.list({ patientId })),
    asWarmupQueryOptions(treatmentPlanQueries.list({ patientId }))
  ];
  const sharedDetailQueries: WarmupQueryOptions[] = [
    asWarmupQueryOptions(allergyQueries.list()),
    asWarmupQueryOptions(dentistQueries.summary({ page: 1, limit: 100 })),
    asWarmupQueryOptions(branchQueries.list({ limit: 100, isActive: true })),
    asWarmupQueryOptions(treatmentQueries.summary()),
    asWarmupQueryOptions(treatmentQueries.summary({ isActive: true }))
  ];

  await ensureRouteQueriesData([
    ...getProtectedAppRouteBaselineQueries(),
    ...patientScopedQueries,
    ...sharedDetailQueries
  ]);

  return queryClient.getQueryData<PatientResponse | null>(detailQuery.queryKey);
}

export async function loadFamilyDetailRouteData(
  familyId: string
): Promise<FamilyResponse | null | undefined> {
  const detailQuery = asWarmupQueryOptions(familyQueries.detail(familyId));

  await ensureRouteQueriesData([
    ...getProtectedAppRouteBaselineQueries(),
    detailQuery,
    asWarmupQueryOptions(patientQueries.list({ page: 1, limit: 1 })),
    asWarmupQueryOptions(
      patientQueries.list({
        page: 1,
        limit: 500,
        excludeFamilyId: familyId,
        includeInactive: true
      })
    )
  ]);

  return queryClient.getQueryData<FamilyResponse | null>(detailQuery.queryKey);
}

export async function ensureStaffDetailRouteData(
  memberId: string
): Promise<void> {
  await ensureRouteQueriesData([
    ...getProtectedAppRouteBaselineQueries(),
    asWarmupQueryOptions(staffQueries.list({})),
    asWarmupQueryOptions(dentistQueries.summary({ page: 1, limit: 100 })),
    asWarmupQueryOptions(staffQueries.permissionGroups()),
    asWarmupQueryOptions(staffQueries.memberPermissions(memberId))
  ]);
}

export async function ensureStockEditRouteData(stockId: string): Promise<void> {
  await ensureRouteQueriesData([
    ...getProtectedAppRouteBaselineQueries(),
    asWarmupQueryOptions(stockQueries.detail(stockId)),
    asWarmupQueryOptions(branchQueries.list())
  ]);
}

function isRouteDataWarmupAllowedByConnection(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (navigator as NavigatorWithConnection).connection;
  if (!connection) {
    return true;
  }

  return (
    connection.saveData !== true &&
    connection.effectiveType !== 'slow-2g' &&
    connection.effectiveType !== '2g'
  );
}

function isVisibleDocument(): boolean {
  return (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
}

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function getCurrentSearch(router: AnyRouter): SearchRecord {
  return router.state.location.search as SearchRecord;
}

function getCurrentPathname(router: AnyRouter): string {
  return router.state.location.pathname;
}

function scheduleIdle(callback: () => void): void {
  const idleWindow = window as IdleCapableWindow;

  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(callback, {
      timeout: ROUTE_DATA_WARMUP_IDLE_TIMEOUT_MS
    });

    return;
  }

  window.setTimeout(callback, ROUTE_DATA_WARMUP_FALLBACK_DELAY_MS);
}

function scheduleAfterPageLoad(callback: () => void): void {
  const runOnIdle = () => {
    scheduleIdle(callback);
  };

  if (document.readyState === 'complete') {
    runOnIdle();

    return;
  }

  window.addEventListener('load', runOnIdle, { once: true });
}

function shouldPauseRouteDataWarmup(router: AnyRouter): boolean {
  return (
    !isVisibleDocument() ||
    !isBrowserOnline() ||
    !isDataWarmupShellRouterActive(router) ||
    router.state.status !== 'idle' ||
    router.state.isLoading
  );
}

function schedulePausedRouteDataWarmup(callback: () => void): void {
  window.setTimeout(callback, ROUTE_DATA_WARMUP_PAUSE_DELAY_MS);
}

async function fetchQueriesWithConcurrency(
  queries: WarmupQueryOptions[]
): Promise<void> {
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(ROUTE_DATA_WARMUP_CONCURRENCY, queries.length) },
    async () => {
      while (cursor < queries.length) {
        const query = queries[cursor];
        cursor += 1;

        if (!query) {
          continue;
        }

        try {
          await fetchWarmupQuery(query);
        } catch {
          void 0;
        }
      }
    }
  );

  await Promise.all(workers);
}

async function fetchQueriesWithConcurrencyStrict(
  queries: WarmupQueryOptions[]
): Promise<void> {
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(ROUTE_DATA_WARMUP_CONCURRENCY, queries.length) },
    async () => {
      while (cursor < queries.length) {
        const query = queries[cursor];
        cursor += 1;

        if (!query) {
          continue;
        }

        await ensureRouteQueryData(query);
      }
    }
  );

  await Promise.all(workers);
}

function getRouteDataWarmupRequestKey(
  path: StaticRouteDataWarmupPath,
  search: SearchRecord
): string {
  const orderedSearch = Object.keys(search)
    .sort()
    .reduce<SearchRecord>((acc, key) => {
      acc[key] = search[key];

      return acc;
    }, {});

  return `${path}:${JSON.stringify(orderedSearch)}`;
}

export function requestRouteDataWarmup(
  path: StaticRouteDataWarmupPath,
  search: SearchRecord = {}
): void {
  const requestKey = getRouteDataWarmupRequestKey(path, search);
  if (requestedRouteDataWarmupKeys.has(requestKey)) {
    return;
  }

  requestedRouteDataWarmupKeys.add(requestKey);

  void getRouteDataWarmupQueriesForPath(path, search)
    .then(fetchQueriesWithConcurrency)
    .catch(() => {
      requestedRouteDataWarmupKeys.delete(requestKey);
    });
}

function getNextRouteDataWarmupPath(
  router: AnyRouter,
  warmedPaths: Set<StaticRouteDataWarmupPath>
): StaticRouteDataWarmupPath | undefined {
  const currentPath = getCurrentPathname(router);
  const currentStaticPath = getCurrentStaticRouteDataWarmupPath(currentPath);

  return currentStaticPath && !warmedPaths.has(currentStaticPath)
    ? currentStaticPath
    : undefined;
}

export function startRouteDataWarmup(
  router: AnyRouter,
  warmupKey: string,
  options?: RouteDataWarmupStartOptions
): void {
  if (typeof window === 'undefined') {
    return;
  }

  routeDataWarmupStartOptions = options ?? {};

  if (startedRouteDataWarmupKey === warmupKey) {
    return;
  }

  activeRouteDataWarmupRunId += 1;
  activeRouteDataWarmupKey = warmupKey;

  if (!isRouteDataWarmupAllowedByConnection()) {
    return;
  }

  const runId = activeRouteDataWarmupRunId;
  startedRouteDataWarmupKey = warmupKey;

  const warmedPaths = new Set<StaticRouteDataWarmupPath>();

  const warmNextRoute = () => {
    scheduleIdle(() => {
      if (!isActiveRouteDataWarmupRun(runId, warmupKey)) {
        return;
      }

      if (shouldPauseRouteDataWarmup(router)) {
        schedulePausedRouteDataWarmup(warmNextRoute);

        return;
      }

      const path = getNextRouteDataWarmupPath(router, warmedPaths);
      if (!path) {
        return;
      }

      const currentPath = getCurrentPathname(router);
      const search =
        getCurrentStaticRouteDataWarmupPath(currentPath) === path
          ? getCurrentSearch(router)
          : {};

      warmedPaths.add(path);

      void getRouteDataWarmupQueriesForPath(path, search)
        .then(fetchQueriesWithConcurrency)
        .catch(() => undefined)
        .finally(() => {
          if (isActiveRouteDataWarmupRun(runId, warmupKey)) {
            warmNextRoute();
          }
        });
    });
  };

  scheduleAfterPageLoad(warmNextRoute);
}
