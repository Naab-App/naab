import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
import type { CashFlowResponse } from '../dashboard/types';
import { expenseKeys } from '../expenses/keys';
import type { Expense, ExpenseListResponse } from '../expenses/types';
import { stockKeys } from './keys';
import type {
  BranchStockListResponse,
  BulkRestockRequest,
  CreateStockItemRequest,
  StockItemListItem,
  StockItemListResponse,
  StockItemResponse,
  StockStatus,
  UpdateStockItemRequest
} from './types';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

function computeStockStatus(
  quantity: number,
  lowStockThreshold = DEFAULT_LOW_STOCK_THRESHOLD
): StockStatus {
  if (quantity === 0) return 'out_of_stock';
  if (quantity <= lowStockThreshold) return 'low_stock';

  return 'in_stock';
}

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
    assetValue: String(newStock.assetValue ?? '0'),
    lowStockThreshold:
      newStock.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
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
  previousBranchStocks: [
    readonly unknown[],
    BranchStockListResponse | undefined
  ][];
  previousExpenseLists: [readonly unknown[], ExpenseListResponse | undefined][];
  previousCashFlowWeekly: CashFlowResponse | undefined;
  previousCashFlowMonthly: CashFlowResponse | undefined;
  recordExpense: boolean;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function updateCashFlowWithExpense(
  cashFlow: CashFlowResponse | undefined,
  expenseAmount: number
): CashFlowResponse | undefined {
  if (!cashFlow || cashFlow.data.length === 0) return cashFlow;

  const today = getTodayDateString();

  const periodIndex = cashFlow.data.findIndex(
    (item) => item.periodStart <= today && today <= item.periodEnd
  );

  if (periodIndex >= 0) {
    const updatedData = [...cashFlow.data];
    const existing = updatedData[periodIndex];
    if (existing) {
      updatedData[periodIndex] = {
        ...existing,
        expense: existing.expense + expenseAmount
      };
    }

    return {
      ...cashFlow,
      data: updatedData,
      totalExpense: (cashFlow.totalExpense ?? 0) + expenseAmount
    };
  }

  const lastPeriod = cashFlow.data[cashFlow.data.length - 1];
  if (lastPeriod) {
    const updatedData = [...cashFlow.data];
    updatedData[updatedData.length - 1] = {
      ...lastPeriod,
      expense: lastPeriod.expense + expenseAmount
    };

    return {
      ...cashFlow,
      data: updatedData,
      totalExpense: (cashFlow.totalExpense ?? 0) + expenseAmount
    };
  }

  return cashFlow;
}

export async function onMutateBulkRestock(
  queryClient: QueryClient,
  variables: BulkRestockRequest
): Promise<BulkRestockOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: stockKeys.lists() });
  await queryClient.cancelQueries({ queryKey: stockKeys.branchStocks() });

  const listsQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });

  const quantityMap = new Map(
    variables.items.map((item) => [item.stockItemId, item.quantity])
  );

  const thresholdMap = new Map<string, number>();
  for (const [, stockList] of listsQueries) {
    if (!stockList) continue;
    for (const item of stockList.data) {
      const lowStockThreshold = (
        item as StockItemListItem & { lowStockThreshold?: number }
      ).lowStockThreshold;
      if (lowStockThreshold !== undefined) {
        thresholdMap.set(item.id, lowStockThreshold);
      }
    }
  }

  for (const [queryKey] of listsQueries) {
    const params = queryKey[2] as { branchId?: string } | undefined;
    if (params?.branchId !== variables.branchId) {
      continue;
    }

    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;
      const newData = old.data.map((item) => {
        const addedQuantity = quantityMap.get(item.id);
        if (addedQuantity !== undefined) {
          const newQuantity = (item.quantity ?? 0) + addedQuantity;
          const newTotalQuantity =
            item.totalQuantity !== undefined
              ? item.totalQuantity + addedQuantity
              : undefined;
          const threshold =
            (item as StockItemListItem & { lowStockThreshold?: number })
              .lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

          return {
            ...item,
            quantity: newQuantity,
            status: computeStockStatus(newQuantity, threshold),
            ...(newTotalQuantity !== undefined && {
              totalQuantity: newTotalQuantity
            })
          };
        }

        return item;
      });

      return {
        ...old,
        data: newData
      };
    });
  }

  const branchStockQueries =
    queryClient.getQueriesData<BranchStockListResponse>({
      queryKey: stockKeys.branchStocks()
    });

  for (const [queryKey] of branchStockQueries) {
    const stockItemId = queryKey[2] as string | undefined;
    if (!stockItemId) continue;

    const addedQuantity = quantityMap.get(stockItemId);
    if (addedQuantity === undefined) continue;

    const threshold =
      thresholdMap.get(stockItemId) ?? DEFAULT_LOW_STOCK_THRESHOLD;

    queryClient.setQueryData<BranchStockListResponse>(queryKey, (old) => {
      if (!old) return old;
      const newData = old.data.map((branchStock) => {
        if (branchStock.branchId === variables.branchId) {
          const newQuantity = branchStock.quantity + addedQuantity;

          return {
            ...branchStock,
            quantity: newQuantity,
            status: computeStockStatus(newQuantity, threshold)
          };
        }

        return branchStock;
      });

      return { ...old, data: newData };
    });
  }

  let previousExpenseLists: [
    readonly unknown[],
    ExpenseListResponse | undefined
  ][] = [];
  let previousCashFlowWeekly: CashFlowResponse | undefined;
  let previousCashFlowMonthly: CashFlowResponse | undefined;
  const recordExpense = variables.recordExpense ?? false;

  if (recordExpense) {
    await queryClient.cancelQueries({ queryKey: expenseKeys.lists() });
    await queryClient.cancelQueries({ queryKey: dashboardKeys.all });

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
          totalAmount += parseFloat(String(item.assetValue ?? 0)) * quantity;
          foundIds.add(item.id);
        }
      }
    }

    const optimisticExpense: Expense = {
      id: crypto.randomUUID(),
      organizationId: '',
      branchId: variables.branchId,
      category: 'stock_purchase',
      totalAmount: String(totalAmount),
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

    previousCashFlowWeekly = queryClient.getQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('weekly')
    );
    previousCashFlowMonthly = queryClient.getQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('monthly')
    );

    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('weekly'),
      (old) => updateCashFlowWithExpense(old, totalAmount)
    );

    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('monthly'),
      (old) => updateCashFlowWithExpense(old, totalAmount)
    );
  }

  return {
    previousLists: listsQueries,
    previousBranchStocks: branchStockQueries,
    previousExpenseLists,
    previousCashFlowWeekly,
    previousCashFlowMonthly,
    recordExpense
  };
}

export function onErrorBulkRestock(
  queryClient: QueryClient,
  context: BulkRestockOptimisticContext | undefined
): void {
  if (!context) return;
  for (const [queryKey, previousData] of context.previousLists) {
    queryClient.setQueryData(queryKey, previousData);
  }
  for (const [queryKey, previousData] of context.previousBranchStocks) {
    queryClient.setQueryData(queryKey, previousData);
  }
  for (const [queryKey, previousData] of context.previousExpenseLists) {
    queryClient.setQueryData(queryKey, previousData);
  }
  if (context.recordExpense) {
    queryClient.setQueryData(
      dashboardKeys.cashFlow('weekly'),
      context.previousCashFlowWeekly
    );
    queryClient.setQueryData(
      dashboardKeys.cashFlow('monthly'),
      context.previousCashFlowMonthly
    );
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
    queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.stockOverview() });
  }
}
