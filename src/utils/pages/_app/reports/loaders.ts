import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const reportsQuery = api.exports.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(reportsQuery);

  await prefetchCachedAppQueries([[null, api.exports.queryOptions.list()]]);

  return { showInitialSkeleton };
}
