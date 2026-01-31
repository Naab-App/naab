import type { QueryClient } from '@tanstack/react-query';

import { type OptimisticContext, createCacheUtils } from '../common';
import { expenseKeys } from '../expenses/keys';
import type { Expense, ExpenseListResponse } from '../expenses/types';
import { stockKeys } from './keys';
import type {
  BulkRestockRequest,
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

export interface BulkRestockOptimisticContext {
  previousLists: [readonly unknown[], StockItemListResponse | undefined][];
  previousExpenseLists: [readonly unknown[], ExpenseListResponse | undefined][];
  recordExpense: boolean;
}

export async function onMutateBulkRestock(
  queryClient: QueryClient,
  variables: BulkRestockRequest
): Promise<BulkRestockOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: stockKeys.lists() });

  const listsQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });

  const quantityMap = new Map(
    variables.items.map((item) => [item.stockItemId, item.quantity])
  );

  for (const [queryKey] of listsQueries) {
    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((item) => {
          const addedQuantity = quantityMap.get(item.id);
          if (addedQuantity !== undefined) {
            return {
              ...item,
              totalQuantity: item.totalQuantity + addedQuantity
            };
          }
          return item;
        })
      };
    });
  }

  let previousExpenseLists: [
    readonly unknown[],
    ExpenseListResponse | undefined
  ][] = [];
  const recordExpense = variables.recordExpense ?? false;

  if (recordExpense) {
    await queryClient.cancelQueries({ queryKey: expenseKeys.lists() });

    previousExpenseLists = queryClient.getQueriesData<ExpenseListResponse>({
      queryKey: expenseKeys.lists()
    });

    let totalAmount = 0;
    const foundIds = new Set<string>();
    for (const [, stockList] of listsQueries) {
      if (!stockList) continue;
      for (const item of stockList.data) {
        if (foundIds.has(item.id)) continue;
        const quantity = quantityMap.get(item.id);
        if (quantity !== undefined) {
          totalAmount += (item.assetValue ?? 0) * quantity;
          foundIds.add(item.id);
        }
      }
    }

    const optimisticExpense: Expense = {
      id: crypto.randomUUID(),
      organizationId: '',
      branchId: variables.branchId,
      category: 'stock_purchase',
      totalAmount,
      notes: variables.notes ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    for (const [queryKey] of previousExpenseLists) {
      queryClient.setQueryData<ExpenseListResponse>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          data: [optimisticExpense, ...old.data],
          meta: { ...old.meta, total: old.meta.total + 1 }
        };
      });
    }
  }

  return { previousLists: listsQueries, previousExpenseLists, recordExpense };
}

export function onErrorBulkRestock(
  queryClient: QueryClient,
  context: BulkRestockOptimisticContext | undefined
): void {
  if (!context) return;
  for (const [queryKey, previousData] of context.previousLists) {
    queryClient.setQueryData(queryKey, previousData);
  }
  for (const [queryKey, previousData] of context.previousExpenseLists) {
    queryClient.setQueryData(queryKey, previousData);
  }
}

export function onSettledBulkRestock(
  queryClient: QueryClient,
  recordExpense?: boolean
): void {
  queryClient.invalidateQueries({ queryKey: stockKeys.lists() });
  queryClient.invalidateQueries({ queryKey: stockKeys.branchStocks() });
  if (recordExpense) {
    queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
  }
}
