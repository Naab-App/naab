import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type DashboardPatientRow,
  type DashboardPatientSortBy,
  hooks as dashboardHooks,
  getCashFlowReferenceTimestampMs
} from '@/lib/convex/data/dashboard';
import type { PatientActivityQueryFilter } from '@/utils/common/patient-activity-filter';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

function normalizeDashboardPatientsSort(
  sortBy: DashboardPatientSortBy | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): {
  sortBy: DashboardPatientSortBy;
  sortOrder: 'asc' | 'desc';
} {
  const allowed: DashboardPatientSortBy[] = [
    'fullName',
    'phone',
    'gender',
    'lastVisitAt',
    'createdAt'
  ];
  const nextBy: DashboardPatientSortBy =
    sortBy !== undefined && allowed.includes(sortBy as DashboardPatientSortBy)
      ? (sortBy as DashboardPatientSortBy)
      : 'createdAt';
  const nextOrder: 'asc' | 'desc' =
    sortOrder ?? (nextBy === 'createdAt' ? 'desc' : 'asc');

  return { sortBy: nextBy, sortOrder: nextOrder };
}

function resolveDashboardQueryEnabled(enabled: unknown) {
  return !(enabled === false);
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
  const { enabled } = options ?? {};
  const isEnabled = resolveDashboardQueryEnabled(enabled);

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
    getCashFlowReferenceTimestampMs
  );

  useEffect(() => {
    const tick = () => {
      const next = getCashFlowReferenceTimestampMs();
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    };
    const id = window.setInterval(tick, 60_000);

    return () => window.clearInterval(id);
  }, []);

  const { sortBy: convexSortBy, sortOrder: convexSortOrder } =
    normalizeDashboardPatientsSort(filters.sortBy, filters.sortOrder);

  const paginationCursor = cursorStack[pageIndex] ?? null;
  const defaultSortOrder = convexSortBy === 'createdAt' ? 'desc' : 'asc';
  const hasDefaultSort =
    convexSortBy === 'createdAt' && convexSortOrder === defaultSortOrder;

  const listArgs = {
    search: getTrimmedName(filters.search) ?? undefined,
    activityFilter: filters.activityFilter,
    ...(hasDefaultSort ? {} : { sortBy: convexSortBy }),
    ...(convexSortOrder === defaultSortOrder
      ? {}
      : { sortOrder: convexSortOrder }),
    ...(filters.activityFilter === undefined ? {} : { referenceTimestamp }),
    ...(pageIndex === 0 ? {} : { cursor: paginationCursor })
  };

  const patientsQuery = dashboardHooks.useGetDashboardPatients(listArgs, {
    enabled: isEnabled
  });
  const live = patientsQuery.data;

  useEffect(() => {
    if (!live || live.isDone || !live.continueCursor) {
      return;
    }
    setCursorStack((stack) => {
      if (stack[pageIndex + 1] === live.continueCursor) {
        return stack;
      }
      const copy = [...stack];
      while (copy.length <= pageIndex + 1) {
        copy.push(null);
      }
      copy[pageIndex + 1] = live.continueCursor;

      return copy;
    });
  }, [live, pageIndex]);

  const rows: DashboardPatientRow[] = live?.page ?? [];
  const isDone = live?.isDone ?? true;
  const totalCount = live
    ? isDone
      ? pageIndex * DASHBOARD_PATIENTS_PAGE_SIZE + rows.length
      : (pageIndex + 2) * DASHBOARD_PATIENTS_PAGE_SIZE
    : 0;
  const isLoading = patientsQuery.isPending;
  const isFetched = patientsQuery.isFetched;

  const goToNextPage = useCallback(() => {
    if (!live || live.isDone || !live.continueCursor) {
      return;
    }
    const nextCursor = live.continueCursor;
    setCursorStack((stack) => {
      const copy = [...stack];
      while (copy.length <= pageIndex + 1) {
        copy.push(null);
      }
      copy[pageIndex + 1] = nextCursor;

      return copy;
    });
    setPageIndex((i) => i + 1);
  }, [live, pageIndex]);

  const goToPreviousPage = useCallback(() => {
    setPageIndex((i) => Math.max(0, i - 1));
  }, []);

  const canGoNext = !!(live && !isDone);
  const canGoPrevious = pageIndex > 0;

  return {
    rows,
    totalCount,
    pageIndex,
    pageSize: DASHBOARD_PATIENTS_PAGE_SIZE,
    isLoading,
    isFetched,
    goToNextPage,
    goToPreviousPage,
    canGoNext,
    canGoPrevious
  };
}
