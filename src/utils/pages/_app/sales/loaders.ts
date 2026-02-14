import { api } from '@/api';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  await prefetchCachedAppQueries([
    [null, api.dashboard.queryOptions.salesStats()],
    [
      null,
      api.invoices.queryOptions.list({
        include: 'payments,visitDetails',
        page: 1,
        limit: 10
      })
    ]
  ]);
}
