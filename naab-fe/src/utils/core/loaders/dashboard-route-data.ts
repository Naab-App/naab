import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { queryClient as defaultQueryClient } from '@/lib/convex/client';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import type { BranchCollectionItem } from '@/lib/convex/data/branches/types';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { StaffContextResponse } from '@/lib/convex/data/staff/types';
import { buildDashboardWarmupQuerySpecs } from '@/lib/convex/data/warmup/dashboard-warmup-specs';
import {
  type WarmupPrefetchResult,
  type WarmupQuerySpec,
  areWarmupQuerySpecsCached,
  prefetchWarmupQuerySpecs
} from '@/lib/convex/data/warmup/prefetch-query-specs';
import type { QueryClient } from '@tanstack/react-query';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';
import { hasPermission } from '@/utils/core/permissions/permission-evaluator';

const HOUR_MS = 60 * 60 * 1000;
const MINUTES_TO_MS = 60 * 1000;

interface DashboardWarmupMarkerParts {
  userId: string;
  clinicId: string;
  stockScopeKey: string;
  localDayKey: string;
  hourBucketMs: number;
}

let activeDashboardWarmupMarkerKey: string | null = null;

function warnDashboardRouteData(message: string, error?: unknown): void {
  if (!import.meta.env.DEV) {
    return;
  }

  if (error !== undefined) {
    console.warn(`[dashboard-route-data] ${message}`, error);

    return;
  }

  console.warn(`[dashboard-route-data] ${message}`);
}

function getLocalTimezoneOffsetMinutes(nowMs: number = Date.now()): number {
  return new Date(nowMs).getTimezoneOffset();
}

function getLocalDayKey(nowMs: number, timezoneOffsetMinutes: number): string {
  const localNowMs = nowMs - timezoneOffsetMinutes * MINUTES_TO_MS;
  const localDate = new Date(localNowMs);

  return [
    localDate.getUTCFullYear(),
    localDate.getUTCMonth(),
    localDate.getUTCDate()
  ].join('-');
}

function getHourBucketMs(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / HOUR_MS) * HOUR_MS;
}

function resolveStockBranchScope(
  branches: readonly { id: string; isMain?: boolean | null }[],
  stockBranchScopePreference: string
): string | undefined {
  if (branches.length === 1) {
    return branches[0]?.id;
  }

  if (
    stockBranchScopePreference !== ALL_BRANCH_STOCK_SCOPE_VALUE &&
    branches.some((branch) => branch.id === stockBranchScopePreference)
  ) {
    return stockBranchScopePreference;
  }

  return undefined;
}

function resolveDashboardStockScopeKey(
  branches: readonly { id: string; isMain?: boolean | null }[],
  stockBranchScopePreference: string
): string {
  return (
    resolveStockBranchScope(branches, stockBranchScopePreference) ??
    ALL_BRANCH_STOCK_SCOPE_VALUE
  );
}

function readStockBranchScopePreference(clinicId: string): string {
  return (
    useStockBranchScopeStore.getState().scopesByClinicId[clinicId] ??
    ALL_BRANCH_STOCK_SCOPE_VALUE
  );
}

function buildDashboardWarmupMarkerKey(
  parts: DashboardWarmupMarkerParts
): string {
  return [
    parts.userId,
    parts.clinicId,
    parts.stockScopeKey,
    parts.localDayKey,
    String(parts.hourBucketMs)
  ].join(':');
}

function hasDashboardWarmupMarker(markerKey: string): boolean {
  return activeDashboardWarmupMarkerKey === markerKey;
}

function setDashboardWarmupMarker(markerKey: string): void {
  activeDashboardWarmupMarkerKey = markerKey;
}

export function resetDashboardRouteWarmup(): void {
  activeDashboardWarmupMarkerKey = null;
}

async function fetchActiveClinic(
  queryClient: QueryClient
): Promise<ActiveClinicResponse | null> {
  try {
    return await queryClient.fetchQuery({
      ...clinicQueries.active(undefined, true)
    });
  } catch (error) {
    warnDashboardRouteData('active clinic fetch failed', error);

    return (
      queryClient.getQueryData<ActiveClinicResponse | null>(
        clinicQueries.active(undefined, true).queryKey
      ) ?? null
    );
  }
}

async function fetchStaffContext(
  queryClient: QueryClient
): Promise<StaffContextResponse | undefined> {
  try {
    return await queryClient.fetchQuery({
      ...staffQueries.context(undefined, true)
    });
  } catch (error) {
    warnDashboardRouteData('staff context fetch failed', error);

    return queryClient.getQueryData<StaffContextResponse>(
      staffQueries.context(undefined, true).queryKey
    );
  }
}

async function fetchBranchCollection(
  queryClient: QueryClient,
  clinicId: string
): Promise<readonly BranchCollectionItem[]> {
  try {
    const branches = await queryClient.fetchQuery({
      ...branchQueries.collection({ clinicId }, true)
    });

    return branches ?? [];
  } catch (error) {
    warnDashboardRouteData('branch collection fetch failed', error);

    return (
      queryClient.getQueryData<BranchCollectionItem[]>(
        branchQueries.collection({ clinicId }, true).queryKey
      ) ?? []
    );
  }
}

async function prefetchDashboardQueries(
  queryClient: QueryClient,
  stockScopeKey: string,
  timezoneOffsetMinutes: number
): Promise<WarmupPrefetchResult> {
  const branchId =
    stockScopeKey === ALL_BRANCH_STOCK_SCOPE_VALUE ? undefined : stockScopeKey;
  const specs = buildDashboardWarmupQuerySpecs({
    timezoneOffsetMinutes,
    branchId
  }) as WarmupQuerySpec[];

  return prefetchWarmupQuerySpecs(specs, queryClient);
}

export async function loadDashboardRouteData(
  queryClient: QueryClient = defaultQueryClient
): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  const authSession = getCachedConvexAuthSession();
  const userId = authSession?.user?.id;
  if (!userId) {
    warnDashboardRouteData('skipped: user not authenticated');

    return;
  }

  const activeClinic = await fetchActiveClinic(queryClient);
  const clinicId = activeClinic?.id;
  if (!clinicId) {
    warnDashboardRouteData('skipped: active clinic not available');

    return;
  }

  const nowMs = Date.now();
  const timezoneOffsetMinutes = getLocalTimezoneOffsetMinutes(nowMs);
  const stockBranchScopePreference = readStockBranchScopePreference(clinicId);

  const staffContext = await fetchStaffContext(queryClient);
  const canReadBranches = hasPermission(
    staffContext,
    PERMISSIONS.BRANCHES_READ
  );

  const branches = canReadBranches
    ? await fetchBranchCollection(queryClient, clinicId)
    : [];

  const stockScopeKey = resolveDashboardStockScopeKey(
    branches,
    stockBranchScopePreference
  );
  const markerKey = buildDashboardWarmupMarkerKey({
    userId,
    clinicId,
    stockScopeKey,
    localDayKey: getLocalDayKey(nowMs, timezoneOffsetMinutes),
    hourBucketMs: getHourBucketMs(nowMs)
  });

  const branchId =
    stockScopeKey === ALL_BRANCH_STOCK_SCOPE_VALUE ? undefined : stockScopeKey;
  const dashboardSpecs = buildDashboardWarmupQuerySpecs({
    timezoneOffsetMinutes,
    branchId
  }) as WarmupQuerySpec[];

  if (
    hasDashboardWarmupMarker(markerKey) &&
    areWarmupQuerySpecsCached(dashboardSpecs, queryClient)
  ) {
    return;
  }

  await prefetchDashboardQueries(
    queryClient,
    stockScopeKey,
    timezoneOffsetMinutes
  );
  setDashboardWarmupMarker(markerKey);
}
