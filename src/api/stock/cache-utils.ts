import type { QueryClient } from '@tanstack/react-query';

import { type OptimisticContext, createCacheUtils } from '../common';
import { dashboardKeys } from '../dashboard/keys';
import type { CashFlowResponse } from '../dashboard/types';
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
  previousCashFlowWeekly: CashFlowResponse | undefined;
  previousCashFlowMonthly: CashFlowResponse | undefined;
  recordExpense: boolean;
}

function getTodayDateLabels(): { daily: string; monthly: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return {
    daily: `${year}-${month}-${day}`,
    monthly: `${year}-${month}`
  };
}

function updateCashFlowWithExpense(
  cashFlow: CashFlowResponse | undefined,
  expenseAmount: number,
  dateLabel: string
): CashFlowResponse | undefined {
  if (!cashFlow) return cashFlow;

  const existingIndex = cashFlow.data.findIndex(
    (item) => item.label === dateLabel
  );

  if (existingIndex >= 0) {
    const updatedData = [...cashFlow.data];
    const existing = updatedData[existingIndex];
    if (existing) {
      updatedData[existingIndex] = {
        ...existing,
        expense: existing.expense + expenseAmount
      };
    }
    return { ...cashFlow, data: updatedData };
  }

  const isMonthly = dateLabel.match(/^\d{4}-\d{2}$/);
  let periodStart: string;
  let periodEnd: string;

  if (isMonthly) {
    const [year, month] = dateLabel.split('-').map(Number);
    periodStart = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    periodEnd = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  } else {
    periodStart = dateLabel;
    periodEnd = dateLabel;
  }

  return {
    ...cashFlow,
    data: [
      ...cashFlow.data,
      {
        periodStart,
        periodEnd,
        label: dateLabel,
        amount: 0,
        expense: expenseAmount
      }
    ]
  };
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
          return {
            ...item,
            quantity: newQuantity,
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

    previousCashFlowWeekly = queryClient.getQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('weekly')
    );
    previousCashFlowMonthly = queryClient.getQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('monthly')
    );

    const dateLabels = getTodayDateLabels();

    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('weekly'),
      (old) => updateCashFlowWithExpense(old, totalAmount, dateLabels.daily)
    );

    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('monthly'),
      (old) => updateCashFlowWithExpense(old, totalAmount, dateLabels.monthly)
    );
  }

  return {
    previousLists: listsQueries,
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
  if (recordExpense) {
    queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
  }
}
