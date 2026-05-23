import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type DashboardPatientRow,
  type DashboardPatientSortBy,
  hooks as dashboardHooks
} from '@/lib/convex/data/dashboard';
import type { PatientActivityQueryFilter } from '@/utils/common/patient-activity-filter';
import { getPatientActivityReferenceTimestampMs } from '@/utils/common/patient-activity-filter';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

const ALLOWED_SORT_BY = new Set<DashboardPatientSortBy>([
  'fullName',
  'phone',
  'gender',
  'lastVisitAt',
  'createdAt'
]);

function normalizeDashboardPatientsSort(
  sortBy: DashboardPatientSortBy | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): { sortBy: DashboardPatientSortBy; sortOrder: 'asc' | 'desc' } {
  const nextBy =
    sortBy !== undefined && ALLOWED_SORT_BY.has(sortBy) ? sortBy : 'createdAt';
  const nextOrder: 'asc' | 'desc' =
    sortOrder ?? (nextBy === 'createdAt' ? 'desc' : 'asc');

  return { sortBy: nextBy, sortOrder: nextOrder };
}

function setStackCursor(
  stack: (string | null)[],
  index: number,
  cursor: string
): (string | null)[] {
  const next = [...stack];
  while (next.length <= index) {
    next.push(null);
  }
  next[index] = cursor;

  return next;
}

export function useDashboardListPatients(
  filters: {
    search: string;
    activityFilter?: PatientActivityQueryFilter;
    sortBy: DashboardPatientSortBy | undefined;
    sortOrder: 'asc' | 'desc' | undefined;
  },
  options?: { enabled?: boolean }
) {
  const isEnabled = options?.enabled !== false;
  const usesActivityFilter = filters.activityFilter !== undefined;

  const [pageIndex, setPageIndex] = useState(0);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const filterKey = useMemo(
    () =>
      JSON.stringify({
        search: filters.search,
        activityFilter: filters.activityFilter,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      }),
    [filters.search, filters.activityFilter, filters.sortBy, filters.sortOrder]
  );
  const prevFilterKeyRef = useRef(filterKey);

  useEffect(() => {
    if (prevFilterKeyRef.current === filterKey) {
      return;
    }
    prevFilterKeyRef.current = filterKey;
    setPageIndex(0);
    setCursorStack([null]);
  }, [filterKey]);

  const [referenceTimestamp, setReferenceTimestamp] = useState(
    getPatientActivityReferenceTimestampMs
  );

  useEffect(() => {
    if (!usesActivityFilter) {
      return;
    }
    const tick = () => {
      const next = getPatientActivityReferenceTimestampMs();
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    };
    const id = window.setInterval(tick, 60_000);

    return () => window.clearInterval(id);
  }, [usesActivityFilter]);

  const { sortBy: convexSortBy, sortOrder: convexSortOrder } =
    normalizeDashboardPatientsSort(filters.sortBy, filters.sortOrder);

  const defaultSortOrder = convexSortBy === 'createdAt' ? 'desc' : 'asc';
  const paginationCursor =
    pageIndex === 0 ? undefined : (cursorStack[pageIndex] ?? null);

  const listArgs = {
    search: getTrimmedName(filters.search) ?? undefined,
    activityFilter: filters.activityFilter,
    ...(convexSortBy === 'createdAt' && convexSortOrder === defaultSortOrder
      ? {}
      : { sortBy: convexSortBy }),
    ...(convexSortOrder === defaultSortOrder
      ? {}
      : { sortOrder: convexSortOrder }),
    ...(usesActivityFilter ? { referenceTimestamp } : {}),
    ...(paginationCursor === undefined ? {} : { cursor: paginationCursor })
  };

  const patientsQuery = dashboardHooks.useGetDashboardPatients(listArgs, {
    enabled: isEnabled
  });
  const live = patientsQuery.data;

  const rows: DashboardPatientRow[] = live?.page ?? [];
  const isDone = live?.isDone ?? true;
  const totalCount = live
    ? pageIndex * DASHBOARD_PATIENTS_PAGE_SIZE + rows.length
    : 0;

  const goToNextPage = useCallback(() => {
    const nextCursor = live?.continueCursor;
    if (!nextCursor || isDone) {
      return;
    }
    setCursorStack((stack) => setStackCursor(stack, pageIndex + 1, nextCursor));
    setPageIndex((index) => index + 1);
  }, [isDone, live?.continueCursor, pageIndex]);

  const goToPreviousPage = useCallback(() => {
    setPageIndex((index) => Math.max(0, index - 1));
  }, []);

  return {
    rows,
    totalCount,
    pageIndex,
    pageSize: DASHBOARD_PATIENTS_PAGE_SIZE,
    isLoading: patientsQuery.isPending,
    isFetched: patientsQuery.isFetched,
    goToNextPage,
    goToPreviousPage,
    canGoNext: Boolean(live && !isDone),
    canGoPrevious: pageIndex > 0
  };
}
