import { api } from '@/api';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export interface StockEditLoaderParams {
  stockId: string;
}

export async function loader(ctx: {
  params: StockEditLoaderParams;
}): Promise<void> {
  await prefetchCachedAppQueries([
    [null, api.stock.queryOptions.detail(ctx.params.stockId)],
    [null, api.stock.queryOptions.categories()],
    [null, api.stock.queryOptions.vendors()],
    [null, api.branches.queryOptions.list()]
  ]);
}
