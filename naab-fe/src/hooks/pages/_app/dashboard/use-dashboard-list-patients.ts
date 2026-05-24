import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type DashboardPatientRow,
  type DashboardPatientSortBy,
  hooks as dashboardHooks,
  getCashFlowReferenceTimestampMs
} from '@/lib/convex/data/dashboard';
import type { GetDashboardPatientsQueryParams } from '@/lib/convex/data/dashboard/types';
import type { PatientActivityQueryFilter } from '@/utils/common/patient-activity-filter';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

const DASHBOARD_PATIENT_SORT_FIELDS: DashboardPatientSortBy[] = [
  'fullName',
  'phone',
  'gender',
  'lastVisitAt',
  'createdAt'
];

function isDashboardPatientSortBy(
  value: DashboardPatientSortBy | undefined
): value is DashboardPatientSortBy {
  return (
    value !== undefined && DASHBOARD_PATIENT_SORT_FIELDS.includes(value)
  );
}

function normalizeDashboardPatientsSort(
  sortBy: DashboardPatientSortBy | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): {
  sortBy: DashboardPatientSortBy;
  sortOrder: 'asc' | 'desc';
} {
  const nextBy = isDashboardPatientSortBy(sortBy) ? sortBy : 'createdAt';
  const nextOrder: 'asc' | 'desc' =
    sortOrder ?? (nextBy === 'createdAt' ? 'desc' : 'asc');

  return { sortBy: nextBy, sortOrder: nextOrder };
}

function buildDashboardPatientsListArgs(options: {
  search: string;
  activityFilter?: PatientActivityQueryFilter;
  sortBy: DashboardPatientSortBy;
  sortOrder: 'asc' | 'desc';
  referenceTimestamp: number;
  pageIndex: number;
  cursor: string | null;
}): GetDashboardPatientsQueryParams {
  const defaultSortOrder =
    options.sortBy === 'createdAt' ? 'desc' : 'asc';
  const usesDefaultSort =
    options.sortBy === 'createdAt' && options.sortOrder === defaultSortOrder;

  return {
    search: getTrimmedName(options.search) ?? undefined,
    activityFilter: options.activityFilter,
    ...(usesDefaultSort ? {} : { sortBy: options.sortBy }),
    ...(options.sortOrder === defaultSortOrder
      ? {}
      : { sortOrder: options.sortOrder }),
    ...(options.activityFilter === undefined
      ? {}
      : { referenceTimestamp: options.referenceTimestamp }),
    ...(options.pageIndex === 0 ? {} : { cursor: options.cursor })
  };
}

function resolveVisiblePatientTotalCount(
  live:
    | {
        isDone: boolean;
        totalCount: number;
        page: DashboardPatientRow[];
      }
    | undefined,
  pageIndex: number
): number {
  if (!live) {
    return 0;
  }
  const visibleSoFar =
    pageIndex * DASHBOARD_PATIENTS_PAGE_SIZE + live.page.length;
  if (live.isDone && live.totalCount > live.page.length) {
    return live.totalCount;
  }

  return visibleSoFar;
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

  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getCashFlowReferenceTimestampMs()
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

  const listArgs = buildDashboardPatientsListArgs({
    search: filters.search,
    activityFilter: filters.activityFilter,
    sortBy: convexSortBy,
    sortOrder: convexSortOrder,
    referenceTimestamp,
    pageIndex,
    cursor: cursorStack[pageIndex] ?? null
  });

  const patientsQuery = dashboardHooks.useGetDashboardPatients(listArgs, {
    enabled: isEnabled
  });
  const live = patientsQuery.data;

  const rows: DashboardPatientRow[] = live?.page ?? [];
  const isDone = live?.isDone ?? true;
  const totalCount = resolveVisiblePatientTotalCount(live, pageIndex);
  const isLoading = patientsQuery.isPending;
  const isFetched = patientsQuery.isFetched;

  const goToNextPage = useCallback(() => {
    if (!live || live.isDone || !live.continueCursor) {
      return;
    }
    const nextCursor = live.continueCursor;
    setCursorStack((stack) => {
      if (stack[pageIndex + 1] === nextCursor) {
        return stack;
      }
      const copy = [...stack];
      while (copy.length <= pageIndex + 1) {
        copy.push(null);
      }
      copy[pageIndex + 1] = nextCursor;

      return copy;
    });
    setPageIndex((index) => index + 1);
  }, [live, pageIndex]);

  const goToPreviousPage = useCallback(() => {
    setPageIndex((index) => Math.max(0, index - 1));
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
