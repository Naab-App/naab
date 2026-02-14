import { api } from '@/api';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  await prefetchCachedAppQueries([
    [null, api.branches.queryOptions.list({ page: 1, limit: 10 })]
  ]);
}
