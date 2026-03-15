import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const patientsQuery = api.patients.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(patientsQuery);

  await prefetchCachedAppQueries([[null, api.patients.queryOptions.list()]]);

  return { showInitialSkeleton };
}
