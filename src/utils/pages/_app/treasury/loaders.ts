import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const summaryQuery = api.treasury.queryOptions.summary();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(summaryQuery);

  await prefetchCachedAppQueries([[null, api.treasury.queryOptions.summary()]]);

  return { showInitialSkeleton };
}
