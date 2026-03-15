import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const allergiesQuery = api.allergies.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(allergiesQuery);

  await prefetchCachedAppQueries([[null, api.allergies.queryOptions.list()]]);

  return { showInitialSkeleton };
}
