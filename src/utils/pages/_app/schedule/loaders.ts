import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';
import { getVisitsDateRangeIso } from '@/utils/pages/_app/loaders';

export async function loader(): Promise<void> {
  const visitsRange = getVisitsDateRangeIso();

  await prefetchCachedAppQueries([
    [
      null,
      api.visits.queryOptions.list({
        start: visitsRange.start,
        end: visitsRange.end
      })
    ],
    [
      PERMISSIONS.BRANCHES_READ,
      api.branches.queryOptions.list({ isActive: true })
    ]
  ]);
}
