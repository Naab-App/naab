import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const branchesQuery = api.branches.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(branchesQuery);

  await prefetchCachedAppQueries([[null, api.branches.queryOptions.list()]]);

  return { showInitialSkeleton };
}
