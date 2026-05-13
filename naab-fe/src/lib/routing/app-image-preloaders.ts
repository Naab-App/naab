import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { GC_TIME } from '@/lib/convex/query-timing';
import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey
} from '@tanstack/react-query';

function prefetchImageQuery<
  TQueryFnData,
  TError,
  TData,
  TQueryKey extends QueryKey
>(
  queryClient: QueryClient,
  options: FetchQueryOptions<TQueryFnData, TError, TData, TQueryKey>
): Promise<unknown> {
  return queryClient
    .prefetchQuery({
      ...options,
      gcTime: Math.min(options.gcTime ?? GC_TIME.SHORT, GC_TIME.SHORT)
    })
    .catch(() => undefined);
}

export async function warmAppImageQueries(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    prefetchImageQuery(queryClient, authQueries.currentUser()),
    prefetchImageQuery(queryClient, clinicQueries.active()),
    prefetchImageQuery(queryClient, staffQueries.list()),
    prefetchImageQuery(
      queryClient,
      dentistQueries.summary({ page: 1, limit: 200 })
    ),
    prefetchImageQuery(
      queryClient,
      patientQueries.list({ page: 1, limit: 50 })
    ),
    prefetchImageQuery(queryClient, stockQueries.list({ page: 1, limit: 50 }))
  ]);
}
