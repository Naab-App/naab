import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ConvexDashboardPatientRow } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { getCashFlowReferenceTimestampMs } from '@/lib/convex/dashboard-mappers';
import type { PatientSortBy } from '@/lib/convex/data/patients/types';

const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

type ConvexDashboardPatientSortBy =
  | 'fullName'
  | 'phone'
  | 'gender'
  | 'isActive'
  | 'createdAt';

function normalizeDashboardPatientsSort(
  sortBy: PatientSortBy | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): {
  sortBy: ConvexDashboardPatientSortBy;
  sortOrder: 'asc' | 'desc';
} {
  const allowed: ConvexDashboardPatientSortBy[] = [
    'fullName',
    'phone',
    'gender',
    'isActive',
    'createdAt'
  ];
  const nextBy: ConvexDashboardPatientSortBy =
    sortBy !== undefined &&
    allowed.includes(sortBy as ConvexDashboardPatientSortBy)
      ? (sortBy as ConvexDashboardPatientSortBy)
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
    isActive?: boolean;
    sortBy: PatientSortBy | undefined;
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
        isActive: filters.isActive,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      }),
    [filters.search, filters.isActive, filters.sortBy, filters.sortOrder]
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

  const listArgs = isEnabled
    ? {
        search: filters.search.trim() || undefined,
        isActive: filters.isActive,
        sortBy: convexSortBy,
        sortOrder: convexSortOrder,
        referenceTimestamp,
        paginationOpts: {
          numItems: DASHBOARD_PATIENTS_PAGE_SIZE,
          cursor: paginationCursor
        }
      }
    : 'skip';

  const live = useConvexQuery(convexApi.dashboard.listPatients, listArgs);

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

  const rows: ConvexDashboardPatientRow[] = live?.page ?? [];
  const totalCount = live?.totalCount ?? 0;
  const isDone = live?.isDone ?? true;
  const isLoading = live === undefined && isEnabled;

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
    goToNextPage,
    goToPreviousPage,
    canGoNext,
    canGoPrevious
  };
}
