import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const salesStatsQuery = api.dashboard.queryOptions.salesStats();
  const invoicesQuery = api.invoices.queryOptions.list({
    include: 'payments,visitDetails'
  });
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(
    salesStatsQuery,
    invoicesQuery
  );

  await prefetchCachedAppQueries([
    [null, api.dashboard.queryOptions.salesStats()],
    [
      null,
      api.invoices.queryOptions.list({
        include: 'payments,visitDetails'
      })
    ]
  ]);

  return { showInitialSkeleton };
}
