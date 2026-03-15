import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const familiesQuery = api.families.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(familiesQuery);

  await prefetchCachedAppQueries([[null, api.families.queryOptions.list()]]);

  return { showInitialSkeleton };
}
