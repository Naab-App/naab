import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const summaryQuery = api.treasury.queryOptions.summary();
  const expensesQuery = api.expenses.queryOptions.list({ limit: 50 });
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(
    summaryQuery,
    expensesQuery
  );

  await prefetchCachedAppQueries([
    [null, api.treasury.queryOptions.summary()],
    [null, api.expenses.queryOptions.list({ limit: 50 })]
  ]);

  return { showInitialSkeleton };
}
