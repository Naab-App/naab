import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { stockKeys } from './keys';
import {
  getBranchStocksFn,
  getStockCategoriesFn,
  getStockItemFn,
  getStockItemsFn,
  getStockVendorsFn
} from './requests';
import type { GetStockItemsQueryParams } from './types';

export function stockListQueryOptions(params?: GetStockItemsQueryParams) {
  return queryOptions({
    queryKey: stockKeys.list(params),
    queryFn: () => getStockItemsFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function stockDetailQueryOptions(stockItemId: string) {
  return queryOptions({
    queryKey: stockKeys.detail(stockItemId),
    queryFn: () => getStockItemFn(stockItemId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function branchStocksQueryOptions(stockItemId: string) {
  return queryOptions({
    queryKey: stockKeys.branchStockList(stockItemId),
    queryFn: () => getBranchStocksFn(stockItemId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function stockCategoriesQueryOptions() {
  return queryOptions({
    queryKey: stockKeys.categories(),
    queryFn: () => getStockCategoriesFn(),
    staleTime: STALE_TIME.LONG,
    gcTime: GC_TIME.LONG
  });
}

export function stockVendorsQueryOptions() {
  return queryOptions({
    queryKey: stockKeys.vendors(),
    queryFn: () => getStockVendorsFn(),
    staleTime: STALE_TIME.LONG,
    gcTime: GC_TIME.LONG
  });
}
