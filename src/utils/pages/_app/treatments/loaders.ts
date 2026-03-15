import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const treatmentsQuery = api.treatments.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(treatmentsQuery);

  await prefetchCachedAppQueries([[null, api.treatments.queryOptions.list()]]);

  return { showInitialSkeleton };
}
