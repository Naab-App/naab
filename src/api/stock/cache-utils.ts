import { type OptimisticContext, createCacheUtils } from '../common';
import { stockKeys } from './keys';
import type {
  CreateStockItemRequest,
  StockItemListItem,
  StockItemListResponse,
  StockItemResponse,
  UpdateStockItemRequest
} from './types';

export type StockOptimisticContext = OptimisticContext<
  StockItemResponse,
  StockItemListResponse
>;

const cacheUtils = createCacheUtils<
  StockItemResponse,
  StockItemListResponse,
  CreateStockItemRequest,
  UpdateStockItemRequest,
  StockItemListItem
>({
  keys: {
    all: stockKeys.all,
    lists: stockKeys.lists,
    detail: stockKeys.detail
  },
  createOptimisticItem: (newStock) => ({
    id: crypto.randomUUID(),
    organizationId: '',
    name: newStock.name,
    category: newStock.category ?? null,
    imageUrl: newStock.imageUrl ?? null,
    sku: newStock.sku ?? null,
    vendor: newStock.vendor ?? null,
    description: newStock.description ?? null,
    tags: newStock.tags ?? null,
    assetValue: newStock.assetValue ?? 0,
    totalQuantity: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })
});

export const onMutateCreateStock = cacheUtils.onMutateCreate;
export const onMutateUpdateStock = cacheUtils.onMutateUpdate;
export const onMutateDeleteStock = cacheUtils.onMutateDelete;
export const onErrorStock = cacheUtils.onError;
export const onSettledStock = cacheUtils.onSettled;
