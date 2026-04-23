import { useCallback, useMemo } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';

const DEFAULT_LIMIT = 200;

/**
 * Patient summary search — Convex subscriptions only (replaces legacy infinite TanStack cache).
 * One page up to {@link DEFAULT_LIMIT} rows; scroll "load more" is a no-op until a cursor API exists.
 */
export function usePatientSummaryList(
  search: string | undefined,
  enabled: boolean
) {
  const summaryQuery = patientsHooks.useInfinitePatientsSummary(search ?? '', {
    enabled,
    limit: DEFAULT_LIMIT
  });
  const rows = useMemo(
    () => summaryQuery.data?.pages.flatMap((page) => page?.data ?? []) ?? [],
    [summaryQuery.data?.pages]
  );
  const fetchNextPage = useCallback(async () => undefined, []);

  return {
    data: summaryQuery.data,
    patients: rows,
    isLoading: summaryQuery.isLoading,
    isLoadingNextPage: summaryQuery.isLoadingNextPage,
    hasNextPage: summaryQuery.hasNextPage,
    fetchNextPage,
    raw: summaryQuery.data?.pages[0]
  };
}
