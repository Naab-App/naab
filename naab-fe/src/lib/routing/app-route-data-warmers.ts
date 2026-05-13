import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as clinicPageQueries } from '@/lib/convex/data/clinic/queries';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import { getCashFlowReferenceTimestampMs } from '@/lib/convex/data/dashboard';
import { queries as dashboardQueries } from '@/lib/convex/data/dashboard/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import {
  getSalesStatsQueryParams,
  salesStatsQueryOptions
} from '@/lib/convex/data/sales-stats/queries';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { queries as subscriptionQueries } from '@/lib/convex/data/subscriptions/queries';
import { queries as treasuryQueries } from '@/lib/convex/data/treasury/queries';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { GC_TIME } from '@/lib/convex/query-timing';
import type { FileRouteTypes } from '@/routeTree.gen';
import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey
} from '@tanstack/react-query';
import { PERMISSIONS } from '@/constants/core/permissions';
import { DEFAULT_PERIOD } from '@/constants/pages/_app/dashboard';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';
import { useUserPreferencesStore } from '@/stores/user-preferences';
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
import { hasPermission } from '@/utils/core/permission-evaluator';
import {
  canWarmRouteDataForPath,
  fetchRoutePermissionData
} from '@/utils/core/route-permission-gates';

type PrefetchTask = () => Promise<unknown>;

interface FilteredTabSearch<TTab extends string> {
  tab?: TTab;
  filters?: string;
}

type FamilyTabFilter = 'all' | 'outstanding' | 'upcoming' | 'noMembers';
type InvoiceTabFilter = 'all' | 'pending' | 'partial' | 'paid';
type ReportTabFilter = 'all' | 'payments' | 'invoices' | 'expenses';
type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';
type BranchTabFilter = 'all' | 'active' | 'inactive';
type StockTabFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type TreatmentTabFilter = 'all' | 'active' | 'inactive';
type AllergyTabFilter = 'all' | 'danger' | 'normal';
type MedicineTabFilter = 'all' | 'recently';

interface StockSearch extends FilteredTabSearch<StockTabFilter> {
  branchId?: string;
}

interface ReservationsSearch {
  dentistId?: string;
  date?: string;
}

const FAMILIES_CONVEX_MAX_LIMIT = 100;
const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

export type AppBackgroundRoutePath =
  (typeof APP_BACKGROUND_ROUTE_DATA_WARM_PATHS)[number];

export const APP_BACKGROUND_ROUTE_DATA_WARM_PATHS = [
  '/',
  '/dashboard',
  '/allergies',
  '/branches',
  '/clinic',
  '/families',
  '/medicines',
  '/patients',
  '/profile',
  '/reports',
  '/reservations',
  '/sales',
  '/schedule',
  '/settings',
  '/staff',
  '/stock',
  '/treasury',
  '/treatments'
] as const satisfies readonly FileRouteTypes['fullPaths'][];

const APP_BACKGROUND_ROUTE_DATA_WARM_PATH_SET = new Set<string>(
  APP_BACKGROUND_ROUTE_DATA_WARM_PATHS
);

function prefetchQuery<TQueryFnData, TError, TData, TQueryKey extends QueryKey>(
  queryClient: QueryClient,
  options: FetchQueryOptions<TQueryFnData, TError, TData, TQueryKey>
): Promise<unknown> {
  return queryClient.prefetchQuery(options).catch(() => undefined);
}

function createPrefetchTask<
  TQueryFnData,
  TError,
  TData,
  TQueryKey extends QueryKey
>(
  queryClient: QueryClient,
  options: FetchQueryOptions<TQueryFnData, TError, TData, TQueryKey>
): PrefetchTask {
  return () => prefetchQuery(queryClient, options);
}

async function prefetchRouteQueries(tasks: PrefetchTask[]): Promise<void> {
  await Promise.all(tasks.map((task) => task()));
}

function serializedFilterFromUrl(filterParam?: string): string | undefined {
  if (!filterParam) {
    return undefined;
  }

  const root = decodeFiltersFromUrl(filterParam);

  return root ? serializeFilterForBackend(root) : undefined;
}

function parseCalendarDaySearchDate(value?: string): Date | null {
  if (!value) {
    return null;
  }

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getDateRangeAroundDate(value?: string): {
  start: string;
  end: string;
} {
  const referenceDate = parseCalendarDaySearchDate(value) ?? new Date();
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  start.setDate(start.getDate() - 7);
  const end = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  end.setDate(end.getDate() + 30);

  return { start: start.toISOString(), end: end.toISOString() };
}

function getDateRangeAroundToday(): { start: string; end: string } {
  return getDateRangeAroundDate();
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

function patientTabToParams(tab: PatientActivityFilter | undefined) {
  if (tab && tab !== DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return { includeInactive: true, activityFilter: tab };
  }

  return { includeInactive: true };
}

function familyTabToFilter(
  tab: FamilyTabFilter | undefined
): string | undefined {
  if (tab === 'outstanding') {
    return serializeBackendRuleFilter({
      field: 'familyTotalUnpaid',
      operator: 'gt',
      value: 0
    });
  }
  if (tab === 'upcoming') {
    return serializeBackendRuleFilter({
      field: 'upcomingVisitCount',
      operator: 'gt',
      value: 0
    });
  }
  if (tab === 'noMembers') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'eq',
      value: 0
    });
  }

  return undefined;
}

function branchTabToParams(tab: BranchTabFilter | undefined) {
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

function treatmentTabToParams(tab: TreatmentTabFilter | undefined) {
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

function allergyTabToParams(tab: AllergyTabFilter | undefined) {
  if (tab === 'danger' || tab === 'normal') {
    return { dangerLevel: tab };
  }

  return {};
}

function stockTabToParams(tab: StockTabFilter | undefined) {
  if (tab && tab !== 'all') {
    return { status: tab };
  }

  return {};
}

async function fetchActiveClinicId(
  queryClient: QueryClient
): Promise<string | null> {
  const activeClinic = await queryClient
    .fetchQuery({
      ...clinicQueries.active(),
      gcTime: GC_TIME.SHORT
    })
    .catch(() => null);

  return activeClinic?.id ?? null;
}

async function resolveStockBranchId(
  queryClient: QueryClient,
  branchId?: string
): Promise<string | undefined> {
  if (branchId === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return undefined;
  }

  if (branchId) {
    return branchId;
  }

  const branches = await queryClient
    .fetchQuery({
      ...branchQueries.list({ isActive: true }),
      gcTime: GC_TIME.SHORT
    })
    .catch(() => undefined);
  const rows = branches?.data ?? [];
  const mainBranch = rows.find((branch) => branch.isMain);

  return mainBranch?.id ?? rows[0]?.id;
}

export async function warmDashboardRouteData(
  queryClient: QueryClient
): Promise<void> {
  const now = Date.now();
  const timezoneOffsetMinutes = new Date(now).getTimezoneOffset();
  const staffContext = await queryClient
    .fetchQuery({
      ...staffQueries.context(undefined, true),
      gcTime: GC_TIME.SHORT
    })
    .catch(() => undefined);
  const canReadDashboardInformation = hasPermission(
    staffContext,
    PERMISSIONS.DASHBOARD_READ
  );
  const shouldPreloadTodayVisits =
    useUserPreferencesStore.getState().appearance.useVisits;
  const tasks: PrefetchTask[] = [
    createPrefetchTask(queryClient, dashboardQueries.kpiStats()),
    createPrefetchTask(
      queryClient,
      dashboardQueries.cashFlow({
        period: DEFAULT_PERIOD,
        referenceTimestamp: getCashFlowReferenceTimestampMs()
      })
    ),
    createPrefetchTask(
      queryClient,
      dashboardQueries.patients({
        sortBy: 'createdAt',
        sortOrder: 'desc',
        referenceTimestamp: getCashFlowReferenceTimestampMs(),
        paginationOpts: {
          numItems: DASHBOARD_PATIENTS_PAGE_SIZE,
          cursor: null
        }
      })
    )
  ];

  if (canReadDashboardInformation) {
    tasks.push(
      createPrefetchTask(queryClient, dashboardQueries.stockOverview()),
      createPrefetchTask(queryClient, dashboardQueries.popularTreatments())
    );
  }

  if (shouldPreloadTodayVisits) {
    tasks.push(
      createPrefetchTask(
        queryClient,
        dashboardQueries.todayVisits({
          referenceTimestamp: getTodayVisitsReferenceTimestampMs(
            now,
            timezoneOffsetMinutes
          ),
          timezoneOffsetMinutes
        })
      )
    );
  }

  await prefetchRouteQueries(tasks);
}

export function warmPatientsRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<PatientActivityFilter>
): Promise<void> {
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      patientQueries.list({
        ...patientTabToParams(search.tab),
        referenceTimestamp: getPatientActivityReferenceTimestampMs(),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function warmFamiliesRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<FamilyTabFilter>
): Promise<void> {
  const filter = combineSerializedBackendFilters([
    serializedFilterFromUrl(search.filters),
    familyTabToFilter(search.tab)
  ]);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      familyQueries.list({
        page: 1,
        limit: FAMILIES_CONVEX_MAX_LIMIT,
        sortOrder: 'asc',
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function warmReservationsRouteData(
  queryClient: QueryClient,
  search: ReservationsSearch
): Promise<void> {
  const range = getDateRangeAroundDate(search.date);

  return prefetchRouteQueries([
    createPrefetchTask(queryClient, visitQueries.list(range)),
    createPrefetchTask(
      queryClient,
      dentistQueries.summary({
        page: 1,
        limit: 200,
        ...(search.dentistId ? { mustInclude: search.dentistId } : {})
      })
    ),
    createPrefetchTask(
      queryClient,
      patientQueries.list({ page: 1, limit: 500 })
    )
  ]);
}

export function warmSalesRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<InvoiceTabFilter>
): Promise<void> {
  const status = search.tab && search.tab !== 'all' ? search.tab : undefined;
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      salesStatsQueryOptions(getSalesStatsQueryParams())
    ),
    createPrefetchTask(
      queryClient,
      invoiceQueries.list({
        ...(status ? { status } : {}),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function warmReportsRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<ReportTabFilter>
): Promise<void> {
  const entityType =
    search.tab && search.tab !== 'all' ? search.tab : undefined;
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(queryClient, authQueries.currentUser()),
    createPrefetchTask(queryClient, branchQueries.collection()),
    createPrefetchTask(
      queryClient,
      reportQueries.list({
        ...(entityType ? { entityType } : {}),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export async function warmClinicRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<ClinicTabFilter>
): Promise<void> {
  const tab = search.tab ?? 'top-doctors';
  const filter = serializedFilterFromUrl(search.filters);
  const permissionData = await fetchRoutePermissionData(queryClient).catch(
    () => undefined
  );
  const canViewDentistInformation = hasPermission(
    permissionData,
    PERMISSIONS.CLINIC_DENTIST_INFORMATION
  );
  const canViewFinancials = hasPermission(
    permissionData,
    PERMISSIONS.CLINIC_FINANCIALS
  );
  const tasks: PrefetchTask[] = [];

  if (canViewDentistInformation) {
    tasks.push(
      createPrefetchTask(
        queryClient,
        clinicPageQueries.dentistInformation(
          tab === 'top-doctors' && filter ? { filter } : undefined
        )
      )
    );
  }

  if (canViewFinancials) {
    tasks.push(
      createPrefetchTask(
        queryClient,
        clinicPageQueries.financialSummary(
          tab === 'transactions' && filter ? { filter } : undefined
        )
      ),
      createPrefetchTask(
        queryClient,
        clinicPageQueries.financialExpenses({
          limit: 50,
          ...(tab === 'expenses' && filter ? { filter } : {})
        })
      )
    );
  }

  await prefetchRouteQueries(tasks);
}

export function warmStaffRouteData(queryClient: QueryClient): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, clinicQueries.active()),
    createPrefetchTask(queryClient, staffQueries.list())
  ]);
}

export function warmBranchesRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<BranchTabFilter>
): Promise<void> {
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      branchQueries.list({
        ...branchTabToParams(search.tab),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export async function warmStockRouteData(
  queryClient: QueryClient,
  search: StockSearch
): Promise<void> {
  const branchId = await resolveStockBranchId(queryClient, search.branchId);
  const filter = serializedFilterFromUrl(search.filters);

  await prefetchRouteQueries([
    createPrefetchTask(queryClient, branchQueries.list({ isActive: true })),
    createPrefetchTask(
      queryClient,
      stockQueries.list({
        ...stockTabToParams(search.tab),
        ...(branchId ? { branchId } : {}),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function warmTreatmentsRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<TreatmentTabFilter>
): Promise<void> {
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      treatmentQueries.list({
        ...treatmentTabToParams(search.tab),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export async function warmAllergiesRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<AllergyTabFilter>
): Promise<void> {
  const clinicId = await fetchActiveClinicId(queryClient);
  const filter = serializedFilterFromUrl(search.filters);

  if (!clinicId) {
    return;
  }

  await prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      allergyQueries.list({
        clinicId,
        ...allergyTabToParams(search.tab),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export async function warmMedicinesRouteData(
  queryClient: QueryClient,
  search: FilteredTabSearch<MedicineTabFilter>
): Promise<void> {
  const clinicId = await fetchActiveClinicId(queryClient);

  if (!clinicId) {
    return;
  }

  await prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      medicineQueries.list({
        clinicId,
        ...(search.tab && search.tab !== 'all' ? { tab: search.tab } : {})
      })
    )
  ]);
}

function createSettingsBillingPrefetchTasks(
  queryClient: QueryClient
): PrefetchTask[] {
  return [
    createPrefetchTask(queryClient, subscriptionQueries.active()),
    createPrefetchTask(queryClient, subscriptionQueries.plans())
  ];
}

export function warmSettingsBillingRouteData(
  queryClient: QueryClient
): Promise<void> {
  return prefetchRouteQueries(createSettingsBillingPrefetchTasks(queryClient));
}

export async function warmSettingsRouteData(
  queryClient: QueryClient
): Promise<void> {
  const permissionData = await fetchRoutePermissionData(queryClient).catch(
    () => undefined
  );
  const tasks: PrefetchTask[] = [
    createPrefetchTask(queryClient, authQueries.currentUser()),
    createPrefetchTask(queryClient, authQueries.authAccounts()),
    createPrefetchTask(queryClient, clinicQueries.active())
  ];

  if (hasPermission(permissionData, PERMISSIONS.SUBSCRIPTION_READ)) {
    tasks.push(...createSettingsBillingPrefetchTasks(queryClient));
  }

  await prefetchRouteQueries(tasks);
}

export function warmTreasuryRouteData(queryClient: QueryClient): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, treasuryQueries.summary())
  ]);
}

export function warmScheduleRouteData(queryClient: QueryClient): Promise<void> {
  const range = getDateRangeAroundToday();

  return prefetchRouteQueries([
    createPrefetchTask(queryClient, branchQueries.list({ isActive: true })),
    createPrefetchTask(queryClient, visitQueries.list(range))
  ]);
}

export function warmStockNewRouteData(
  _queryClient: QueryClient
): Promise<void> {
  return Promise.resolve();
}

export function warmPatientDetailRouteData(
  queryClient: QueryClient,
  patientId: string
): Promise<void> {
  return (async () => {
    const permissionData = await fetchRoutePermissionData(queryClient).catch(
      () => undefined
    );
    const tasks: PrefetchTask[] = [
      createPrefetchTask(queryClient, clinicQueries.active()),
      createPrefetchTask(queryClient, patientQueries.detail(patientId, true)),
      createPrefetchTask(queryClient, allergyQueries.patient({ patientId })),
      createPrefetchTask(queryClient, visitQueries.punctuality(patientId, true))
    ];

    if (hasPermission(permissionData, PERMISSIONS.UPLOADS_READ)) {
      tasks.push(
        createPrefetchTask(
          queryClient,
          patientAttachmentQueries.list({ patientId })
        )
      );
    }

    await prefetchRouteQueries(tasks);
  })();
}

export function warmFamilyDetailRouteData(
  queryClient: QueryClient,
  familyId: string
): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, clinicQueries.active()),
    createPrefetchTask(queryClient, familyQueries.detail(familyId, true))
  ]);
}

export function warmStaffMemberDetailRouteData(
  queryClient: QueryClient,
  memberId: string
): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, clinicQueries.active()),
    createPrefetchTask(queryClient, staffQueries.list()),
    createPrefetchTask(
      queryClient,
      dentistQueries.list({ page: 1, limit: 100 })
    ),
    createPrefetchTask(queryClient, staffQueries.context(undefined, true)),
    createPrefetchTask(
      queryClient,
      staffQueries.permissionGroups(undefined, true)
    ),
    createPrefetchTask(
      queryClient,
      staffQueries.memberPermissions(memberId, true)
    )
  ]);
}

export function warmStockEditRouteData(
  queryClient: QueryClient,
  stockItemId: string
): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, stockQueries.detail(stockItemId, true))
  ]);
}

function parseTab<T extends string>(
  search: Record<string, unknown>,
  allowed: readonly T[]
): T | undefined {
  const raw = search.tab;
  if (typeof raw !== 'string') {
    return undefined;
  }

  return allowed.includes(raw as T) ? (raw as T) : undefined;
}

function parseFilters(search: Record<string, unknown>): string | undefined {
  const raw = search.filters;
  if (typeof raw !== 'string') {
    return undefined;
  }

  return raw;
}

export function defaultBackgroundSearchForPath(
  path: AppBackgroundRoutePath
): Record<string, unknown> {
  switch (path) {
    case '/patients':
      return { tab: 'all' };
    case '/sales':
      return { tab: 'all' };
    case '/reports':
      return { tab: 'all' };
    case '/clinic':
      return { tab: 'top-doctors' };
    case '/branches':
      return { tab: 'all' };
    case '/stock':
      return { tab: 'all' };
    case '/treatments':
      return { tab: 'all' };
    case '/allergies':
      return { tab: 'all' };
    case '/families':
      return { tab: 'all' };
    case '/medicines':
      return { tab: 'all' };
    default:
      return {};
  }
}

export function defaultWarmSearchForPath(
  pathname: string
): Record<string, unknown> {
  const path =
    pathname !== '/' && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  if (!APP_BACKGROUND_ROUTE_DATA_WARM_PATH_SET.has(path)) {
    return {};
  }

  return defaultBackgroundSearchForPath(path as AppBackgroundRoutePath);
}

export async function warmRouteDataForPath(
  queryClient: QueryClient,
  pathname: string,
  search: Record<string, unknown>
): Promise<void> {
  const path =
    pathname !== '/' && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  if (!(await canWarmRouteDataForPath(queryClient, path))) {
    return;
  }

  const patientDetailMatch = path.match(/^\/patients\/([^/]+)$/);
  if (patientDetailMatch?.[1]) {
    await warmPatientDetailRouteData(queryClient, patientDetailMatch[1]);

    return;
  }

  const familyDetailMatch = path.match(/^\/families\/([^/]+)$/);
  if (familyDetailMatch?.[1]) {
    await warmFamilyDetailRouteData(queryClient, familyDetailMatch[1]);

    return;
  }

  const stockEditMatch = path.match(/^\/stock\/([^/]+)\/edit$/);
  if (stockEditMatch?.[1]) {
    await warmStockEditRouteData(queryClient, stockEditMatch[1]);

    return;
  }

  const staffDetailMatch = path.match(/^\/staff\/([^/]+)$/);
  if (staffDetailMatch?.[1]) {
    await warmStaffMemberDetailRouteData(queryClient, staffDetailMatch[1]);

    return;
  }

  switch (path) {
    case '/':
    case '/dashboard':
      await warmDashboardRouteData(queryClient);

      return;
    case '/patients': {
      const tab = parseTab(search, PATIENT_ACTIVITY_FILTER_VALUES);

      await warmPatientsRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/reservations':
      await warmReservationsRouteData(queryClient, {
        dentistId:
          typeof search.dentistId === 'string' ? search.dentistId : undefined,
        date: typeof search.date === 'string' ? search.date : undefined
      });

      return;
    case '/sales': {
      const tab = parseTab(search, [
        'all',
        'pending',
        'partial',
        'paid'
      ] as const);

      await warmSalesRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/reports': {
      const tab = parseTab(search, [
        'all',
        'payments',
        'invoices',
        'expenses'
      ] as const);

      await warmReportsRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/clinic': {
      const tab = parseTab(search, [
        'top-doctors',
        'transactions',
        'expenses'
      ] as const);

      await warmClinicRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/staff':
      await warmStaffRouteData(queryClient);

      return;
    case '/branches': {
      const tab = parseTab(search, ['all', 'active', 'inactive'] as const);

      await warmBranchesRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/stock': {
      const tab = parseTab(search, [
        'all',
        'in_stock',
        'low_stock',
        'out_of_stock'
      ] as const);

      await warmStockRouteData(queryClient, {
        tab,
        branchId:
          typeof search.branchId === 'string' ? search.branchId : undefined,
        filters: parseFilters(search)
      });

      return;
    }
    case '/treatments': {
      const tab = parseTab(search, ['all', 'active', 'inactive'] as const);

      await warmTreatmentsRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/allergies': {
      const tab = parseTab(search, ['all', 'danger', 'normal'] as const);

      await warmAllergiesRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/families': {
      const tab = parseTab(search, [
        'all',
        'outstanding',
        'upcoming',
        'noMembers'
      ] as const);

      await warmFamiliesRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/medicines': {
      const tab = parseTab(search, ['all', 'recently'] as const);

      await warmMedicinesRouteData(queryClient, {
        tab,
        filters: parseFilters(search)
      });

      return;
    }
    case '/settings':
      await warmSettingsRouteData(queryClient);

      return;
    case '/treasury':
      await warmTreasuryRouteData(queryClient);

      return;
    case '/schedule':
      await warmScheduleRouteData(queryClient);

      return;
    case '/stock/new':
      await warmStockNewRouteData(queryClient);

      break;
    default:
      break;
  }
}
