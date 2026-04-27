import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as clinicPageQueries } from '@/lib/convex/data/clinic/queries';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import { queries as dashboardQueries } from '@/lib/convex/data/dashboard/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import {
  getSalesStatsQueryParams,
  salesStatsQueryOptions
} from '@/lib/convex/data/sales-stats/queries';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { DEFAULT_PERIOD } from '@/constants/pages/_app/dashboard';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { decodeFiltersFromUrl } from '@/utils/common/filter-url';
import {
  combineSerializedBackendFilters,
  serializeBackendRuleFilter,
  serializeFilterForBackend
} from '@/utils/common/filter-serializer';
import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey
} from '@tanstack/react-query';

type PrefetchTask = () => Promise<unknown>;
interface FilteredTabSearch<TTab extends string> {
  tab?: TTab;
  filters?: string;
}

interface StockSearch extends FilteredTabSearch<StockTabFilter> {
  branchId?: string;
}

interface ReservationsSearch {
  dentistId?: string;
}

type PatientTabFilter = 'all' | 'active' | 'inactive';
type FamilyTabFilter = 'all' | 'single' | 'multiple';
type InvoiceTabFilter = 'all' | 'pending' | 'partial' | 'paid';
type ReportTabFilter = 'all' | 'payments' | 'invoices' | 'expenses';
type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';
type BranchTabFilter = 'all' | 'active' | 'inactive';
type StockTabFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type TreatmentTabFilter = 'all' | 'active' | 'inactive';
type AllergyTabFilter = 'all' | 'danger' | 'normal';
type MedicineTabFilter = 'all' | 'single' | 'multiple';

const FAMILIES_CONVEX_MAX_LIMIT = 100;
const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

function prefetchQuery<
  TQueryFnData,
  TError,
  TData,
  TQueryKey extends QueryKey
>(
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

async function prefetchRouteQueries(
  tasks: PrefetchTask[]
): Promise<void> {
  await Promise.all(tasks.map((task) => task()));
}

function serializedFilterFromUrl(filterParam?: string): string | undefined {
  if (!filterParam) {
    return undefined;
  }

  const root = decodeFiltersFromUrl(filterParam);

  return root ? serializeFilterForBackend(root) : undefined;
}

function getDateRangeAroundToday(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - 7);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  end.setDate(end.getDate() + 30);

  return { start: start.toISOString(), end: end.toISOString() };
}

function getCashFlowReferenceTimestampMs(): number {
  const now = new Date();

  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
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

function patientTabToParams(tab: PatientTabFilter | undefined) {
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

function familyTabToFilter(tab: FamilyTabFilter | undefined): string | undefined {
  if (tab === 'single') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'eq',
      value: 1
    });
  }
  if (tab === 'multiple') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'gt',
      value: 1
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
    .fetchQuery(clinicQueries.active())
    .catch(() => null);

  return activeClinic?.id ?? null;
}

async function resolveStockBranchId(
  queryClient: QueryClient,
  branchId?: string
): Promise<string | undefined> {
  if (branchId) {
    return branchId;
  }

  const branches = await queryClient
    .fetchQuery(branchQueries.list({ isActive: true }))
    .catch(() => undefined);
  const rows = branches?.data ?? [];
  const mainBranch = rows.find((branch) => branch.isMain);

  return mainBranch?.id ?? rows[0]?.id;
}

export function preloadDashboardRoute(queryClient: QueryClient): Promise<void> {
  const now = Date.now();
  const timezoneOffsetMinutes = new Date(now).getTimezoneOffset();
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
    createPrefetchTask(queryClient, dashboardQueries.stockOverview()),
    createPrefetchTask(queryClient, dashboardQueries.popularTreatments()),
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

  return prefetchRouteQueries(tasks);
}

export function preloadPatientsRoute(
  queryClient: QueryClient,
  search: FilteredTabSearch<PatientTabFilter>
): Promise<void> {
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      patientQueries.list({
        ...patientTabToParams(search.tab),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function preloadFamiliesRoute(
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

export function preloadReservationsRoute(
  queryClient: QueryClient,
  search: ReservationsSearch
): Promise<void> {
  const range = getDateRangeAroundToday();

  return prefetchRouteQueries([
    createPrefetchTask(queryClient, visitQueries.list(range)),
    createPrefetchTask(
      queryClient,
      dentistQueries.list({
        page: 1,
        limit: 200,
        ...(search.dentistId ? { mustInclude: search.dentistId } : {})
      })
    ),
    createPrefetchTask(queryClient, patientQueries.list({ page: 1, limit: 500 }))
  ]);
}

export function preloadSalesRoute(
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

export function preloadReportsRoute(
  queryClient: QueryClient,
  search: FilteredTabSearch<ReportTabFilter>
): Promise<void> {
  const entityType = search.tab && search.tab !== 'all' ? search.tab : undefined;
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(queryClient, authQueries.currentUser()),
    createPrefetchTask(
      queryClient,
      reportQueries.list({
        ...(entityType ? { entityType } : {}),
        ...(filter ? { filter } : {})
      })
    )
  ]);
}

export function preloadClinicRoute(
  queryClient: QueryClient,
  search: FilteredTabSearch<ClinicTabFilter>
): Promise<void> {
  const tab = search.tab ?? 'top-doctors';
  const filter = serializedFilterFromUrl(search.filters);

  return prefetchRouteQueries([
    createPrefetchTask(
      queryClient,
      clinicPageQueries.summary(
        tab === 'expenses' || !filter ? undefined : { filter }
      )
    ),
    createPrefetchTask(
      queryClient,
      clinicPageQueries.expenses({
        limit: 50,
        ...(tab === 'expenses' && filter ? { filter } : {})
      })
    )
  ]);
}

export function preloadStaffRoute(queryClient: QueryClient): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, clinicQueries.active()),
    createPrefetchTask(queryClient, staffQueries.list())
  ]);
}

export function preloadBranchesRoute(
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

export async function preloadStockRoute(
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

export function preloadTreatmentsRoute(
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

export async function preloadAllergiesRoute(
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

export async function preloadMedicinesRoute(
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

export function preloadSettingsRoute(queryClient: QueryClient): Promise<void> {
  return prefetchRouteQueries([
    createPrefetchTask(queryClient, authQueries.currentUser()),
    createPrefetchTask(queryClient, authQueries.authAccounts()),
    createPrefetchTask(queryClient, clinicQueries.active())
  ]);
}
