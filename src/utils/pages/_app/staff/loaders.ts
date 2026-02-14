import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  await prefetchCachedAppQueries([
    [PERMISSIONS.DENTISTS_READ, api.dentists.queryOptions.list()],
    [null, api.clinics.queryOptions.staffList({ page: 1, limit: 10 })]
  ]);
}
