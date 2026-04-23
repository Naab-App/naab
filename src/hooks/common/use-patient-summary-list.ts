import { useCallback, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from '@/lib/convex/convex-react-bindings';

const DEFAULT_LIMIT = 200;

/**
 * Patient summary search — Convex subscriptions only (replaces legacy infinite TanStack cache).
 * One page up to {@link DEFAULT_LIMIT} rows; scroll "load more" is a no-op until a cursor API exists.
 */
export function usePatientSummaryList(
  search: string | undefined,
  enabled: boolean
) {
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const data = useQuery(
    convexApi.patients.getSummary,
    authedQuerySkip || !enabled
      ? 'skip'
      : {
          search: search && search.length > 0 ? search : undefined,
          page: 1,
          limit: DEFAULT_LIMIT
        }
  );

  const rows = useMemo(() => data?.data ?? [], [data]);
  const isPending = !authedQuerySkip && enabled && data === undefined;
  const fetchNextPage = useCallback(async () => undefined, []);

  return {
    data: data === undefined ? undefined : { pages: [{ data: rows }], pageParams: [1] },
    patients: rows,
    isPending,
    isLoading: isPending && rows.length === 0,
    isFetching: isPending,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage,
    isError: false,
    raw: data
  };
}
