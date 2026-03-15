import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const staffQuery = api.clinics.queryOptions.staffList();
  const dentistsQuery = api.dentists.queryOptions.list();
  const showInitialSkeleton = shouldShowInitialSkeletonForQueries(
    staffQuery,
    dentistsQuery
  );

  await prefetchCachedAppQueries([
    [PERMISSIONS.DENTISTS_READ, api.dentists.queryOptions.list()],
    [null, api.clinics.queryOptions.staffList()]
  ]);

  return { showInitialSkeleton };
}
