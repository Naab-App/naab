import { api } from '@/api';
import {
  prefetchCachedAppQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export async function loader() {
  const templatesQuery = api.prescriptionTemplates.queryOptions.list({
    limit: 100
  });
  const showInitialSkeleton =
    shouldShowInitialSkeletonForQueries(templatesQuery);

  await prefetchCachedAppQueries([
    [null, api.prescriptionTemplates.queryOptions.list({ limit: 100 })]
  ]);

  return { showInitialSkeleton };
}
