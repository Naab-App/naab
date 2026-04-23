import {
  infiniteQueryOptions,
  queryOptions as tanstackQueryOptions
} from '@/lib/convex/live-state';

import { GC_TIME, STALE_TIME } from '../common/constants';
import { getNextPageParam } from '../common/infinite-query-helpers';
import { keys } from './keys';
import { functions } from './requests';
import type { GetStockItemsQueryParams } from '../common/api-types';

const STOCK_INFINITE_PAGE_SIZE = 250;

export const queryOptions = {
  list: (params?: GetStockItemsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getStockItems(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (stockItemId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(stockItemId),
      queryFn: () => functions.getStockItem(stockItemId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  branchStocks: (stockItemId: string) =>
    tanstackQueryOptions({
      queryKey: keys.branchStockList(stockItemId),
      queryFn: () => functions.getBranchStocks(stockItemId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  categories: () =>
    tanstackQueryOptions({
      queryKey: keys.categories(),
      queryFn: () => functions.getStockCategories(),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  vendors: () =>
    tanstackQueryOptions({
      queryKey: keys.vendors(),
      queryFn: () => functions.getStockVendors(),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  infiniteList: (params?: Omit<GetStockItemsQueryParams, 'page'>) => {
    const limit = params?.limit ?? STOCK_INFINITE_PAGE_SIZE;

    return infiniteQueryOptions({
      queryKey: keys.infiniteList({ ...params, limit }),
      queryFn: ({ pageParam }) =>
        functions.getStockItems({
          ...params,
          page: pageParam,
          limit
        }),
      initialPageParam: 1,
      getNextPageParam,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    });
  }
};

export const stockListQueryOptions = queryOptions.list;
export const stockInfiniteListQueryOptions = queryOptions.infiniteList;
export const stockDetailQueryOptions = queryOptions.detail;
export const branchStocksQueryOptions = queryOptions.branchStocks;
export const stockCategoriesQueryOptions = queryOptions.categories;
export const stockVendorsQueryOptions = queryOptions.vendors;
