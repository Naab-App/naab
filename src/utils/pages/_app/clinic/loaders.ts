import { api } from '@/api';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  await prefetchCachedAppQueries([
    [null, api.treasury.queryOptions.summary()],
    [null, api.expenses.queryOptions.list({ limit: 50 })]
  ]);
}
