import { api } from '@/api';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export async function loader(): Promise<void> {
  await prefetchCachedAppQueries([
    [null, api.prescriptionTemplates.queryOptions.list({ limit: 100 })]
  ]);
}
