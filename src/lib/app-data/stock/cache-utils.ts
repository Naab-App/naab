import type { InfiniteData, QueryClient } from '@/lib/react-query-compat';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
import type {
  CashFlowResponse,
  DashboardStockOverviewResponse
} from '../dashboard/types';
import { expenseKeys } from '../expenses/keys';
import type { Expense, ExpenseListResponse } from '../expenses/types';
import { stockKeys } from './keys';
import type {
  AddBranchStockRequest,
  BranchStockListResponse,
  BranchStockResponse,
  BulkRestockRequest,
  CreateStockItemRequest,
  StockItemListItem,
  StockItemListResponse,
  StockItemResponse,
  StockStatus,
  UpdateBranchStockRequest,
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

export type StockCreateOptimisticContext = StockOptimisticContext & {
  previousStockOverview: DashboardStockOverviewResponse | undefined;
  previousInfiniteLists: [
    readonly unknown[],
    InfiniteData<StockItemListResponse> | undefined
  ][];
};

function mergeStockOverviewForCreate(
  base: DashboardStockOverviewResponse,
  newStock: CreateStockItemRequest,
  tempId: string
): DashboardStockOverviewResponse {
  const threshold = newStock.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  const assetValue = String(newStock.assetValue ?? '0');
  const branchRows =
    newStock.branchStocks && newStock.branchStocks.length > 0
      ? newStock.branchStocks.map((bs) => ({
          branchId: bs.branchId,
          branchName:
            base.branches.find((b) => b.id === bs.branchId)?.name ?? '',
          quantity: bs.quantity ?? 0
        }))
      : base.branches[0]
        ? [
            {
              branchId: base.branches[0].id,
              branchName: base.branches[0].name,
              quantity: 0
            }
          ]
        : [];

  const counts = { ...base.counts };
  const criticalItems = [...base.criticalItems];

  for (const row of branchRows) {
    const { quantity, branchId, branchName } = row;
    counts.total += 1;

    if (quantity <= 0) {
      counts.outOfStock += 1;
      criticalItems.unshift({
        stockItemId: tempId,
        stockItemName: newStock.name,
        branchId,
        branchName,
        quantity,
        assetValue,
        status: 'out_of_stock'
      });
    } else if (quantity <= threshold) {
      counts.lowStock += 1;
      criticalItems.unshift({
        stockItemId: tempId,
        stockItemName: newStock.name,
        branchId,
        branchName,
        quantity,
        assetValue,
        status: 'low_stock'
      });
    } else {
      counts.available += 1;
    }
  }

  return { ...base, counts, criticalItems };
}

function createOptimisticStockItem(
  newStock: CreateStockItemRequest,
  optimisticId?: string
): StockItemListItem {
  const lowStockThreshold =
    newStock.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  const totalQuantity =
    newStock.branchStocks?.reduce((sum, bs) => sum + (bs.quantity ?? 0), 0) ??
    0;

  return {
    id: optimisticId ?? crypto.randomUUID(),
    organizationId: '',
    name: newStock.name,
    category: newStock.category ?? null,
    quantity: totalQuantity,
    imageUrl: newStock.imageUrl ?? null,
    imageStorageId: newStock.imageStorageId ?? null,
    sku: newStock.sku ?? null,
    vendor: newStock.vendor ?? null,
    description: newStock.description ?? null,
    tags: newStock.tags ?? null,
    assetValue: String(newStock.assetValue ?? '0'),
    lowStockThreshold,
    totalQuantity,
    status: computeStockStatus(totalQuantity, lowStockThreshold),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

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
  createOptimisticItem: createOptimisticStockItem
});

function restoreStockListQueriesFromMap(
  queryClient: QueryClient,
  previousLists: Map<string, StockItemListResponse> | undefined
): void {
  if (!previousLists) return;
  for (const [serializedKey, data] of previousLists) {
    queryClient.setQueryData(
      JSON.parse(serializedKey) as readonly unknown[],
      data
    );
  }
}

function patchListItemFromDetail(
  item: StockItemListItem,
  detail: StockItemResponse,
  listParams: { branchId?: string } | undefined
): StockItemListItem {
  if (item.id !== detail.id) return item;
  const threshold = detail.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  const branchRow = listParams?.branchId
    ? detail.branchStocks?.find((b) => b.branchId === listParams.branchId)
    : undefined;
  const totalQuantity = detail.totalQuantity ?? item.totalQuantity;
  const quantity =
    branchRow !== undefined
      ? branchRow.quantity
      : item.quantity !== undefined && totalQuantity !== undefined
        ? item.quantity
        : totalQuantity;
  const status =
    branchRow !== undefined
      ? branchRow.status
      : computeStockStatus(totalQuantity ?? 0, threshold);

  return {
    ...item,
    name: detail.name,
    category: detail.category,
    imageUrl: detail.imageUrl,
    sku: detail.sku,
    vendor: detail.vendor,
    description: detail.description,
    tags: detail.tags,
    assetValue: detail.assetValue,
    lowStockThreshold: detail.lowStockThreshold,
    totalQuantity,
    quantity,
    status,
    updatedAt: detail.updatedAt
  };
}

export function patchStockListsAndInfiniteFromDetail(
  queryClient: QueryClient,
  detail: StockItemResponse
): void {
  const stockItemId = detail.id;
  const listQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  for (const [queryKey, listData] of listQueries) {
    if (!listData) continue;
    const params = queryKey[2] as { branchId?: string } | undefined;
    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === stockItemId
            ? patchListItemFromDetail(item, detail, params)
            : item
        )
      };
    });
  }

  const infiniteQueries = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  for (const [queryKey, infData] of infiniteQueries) {
    if (!infData?.pages?.length) continue;
    const params = queryKey[2] as { branchId?: string } | undefined;
    queryClient.setQueryData<InfiniteData<StockItemListResponse>>(
      queryKey,
      (old) => {
        if (!old?.pages?.length) return old;

        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((item) =>
              item.id === stockItemId
                ? patchListItemFromDetail(item, detail, params)
                : item
            )
          }))
        };
      }
    );
  }
}

export function removeStockItemFromListCaches(
  queryClient: QueryClient,
  stockItemId: string
): void {
  queryClient.setQueriesData<StockItemListResponse>(
    { queryKey: stockKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.filter((item) => item.id !== stockItemId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );
  queryClient.setQueriesData<InfiniteData<StockItemListResponse>>(
    { queryKey: stockKeys.infiniteLists() },
    (old) => {
      if (!old?.pages?.length) return old;

      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.filter((item) => item.id !== stockItemId),
          meta: { ...page.meta, total: Math.max(0, page.meta.total - 1) }
        }))
      };
    }
  );
}

export function applyBranchStockQuantityToStockCaches(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  newBranchQuantity: number
): void {
  const previousDetail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  const threshold =
    previousDetail?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

  const oldBranchQuantity =
    previousDetail?.branchStocks?.find((b) => b.branchId === branchId)
      ?.quantity ?? 0;
  const quantityDelta = newBranchQuantity - oldBranchQuantity;

  queryClient.setQueryData<BranchStockListResponse>(
    stockKeys.branchStockList(stockItemId),
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((bs) => {
          if (bs.branchId !== branchId) return bs;

          return {
            ...bs,
            quantity: newBranchQuantity,
            status: computeStockStatus(newBranchQuantity, threshold)
          };
        })
      };
    }
  );

  queryClient.setQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId),
    (old) => {
      if (!old) return old;

      const branchStocks = old.branchStocks?.map((bs) => {
        if (bs.branchId !== branchId) return bs;

        return {
          ...bs,
          quantity: newBranchQuantity,
          status: computeStockStatus(newBranchQuantity, threshold)
        };
      });
      const newTotalQuantity =
        old.totalQuantity !== undefined
          ? old.totalQuantity + quantityDelta
          : undefined;

      return {
        ...old,
        ...(newTotalQuantity !== undefined && {
          totalQuantity: newTotalQuantity
        }),
        ...(branchStocks !== undefined && { branchStocks })
      };
    }
  );

  const listQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = queryKey[2] as { branchId?: string } | undefined;
    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) => {
          if (item.id !== stockItemId) return item;

          if (params?.branchId === branchId) {
            return {
              ...item,
              quantity: newBranchQuantity,
              status: computeStockStatus(newBranchQuantity, threshold),
              ...(item.totalQuantity !== undefined && {
                totalQuantity: item.totalQuantity + quantityDelta
              })
            };
          }

          if (item.totalQuantity !== undefined) {
            const updatedTotal = item.totalQuantity + quantityDelta;

            return {
              ...item,
              totalQuantity: updatedTotal,
              ...(item.quantity !== undefined && {
                quantity: item.quantity + quantityDelta
              }),
              status: computeStockStatus(updatedTotal, threshold)
            };
          }

          return item;
        })
      };
    });
  }

  const infiniteQueries = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  for (const [queryKey] of infiniteQueries) {
    const params = queryKey[2] as { branchId?: string } | undefined;
    queryClient.setQueryData<InfiniteData<StockItemListResponse>>(
      queryKey,
      (old) => {
        if (!old?.pages?.length) return old;

        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((item) => {
              if (item.id !== stockItemId) return item;

              if (params?.branchId === branchId) {
                return {
                  ...item,
                  quantity: newBranchQuantity,
                  status: computeStockStatus(newBranchQuantity, threshold),
                  ...(item.totalQuantity !== undefined && {
                    totalQuantity: item.totalQuantity + quantityDelta
                  })
                };
              }

              if (item.totalQuantity !== undefined) {
                const updatedTotal = item.totalQuantity + quantityDelta;

                return {
                  ...item,
                  totalQuantity: updatedTotal,
                  ...(item.quantity !== undefined && {
                    quantity: item.quantity + quantityDelta
                  }),
                  status: computeStockStatus(updatedTotal, threshold)
                };
              }

              return item;
            })
          }))
        };
      }
    );
  }
}

export async function onMutateCreateStock(
  queryClient: QueryClient,
  newStock: CreateStockItemRequest
): Promise<StockCreateOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: stockKeys.infiniteLists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: dashboardKeys.stockOverview(),
    exact: false
  });

  const previousStockOverview =
    queryClient.getQueryData<DashboardStockOverviewResponse>(
      dashboardKeys.stockOverview()
    );
  const previousInfiniteLists = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });

  const context = await cacheUtils.onMutateCreate(queryClient, newStock);
  const optimisticItem = createOptimisticStockItem(newStock, context.tempId);

  queryClient.setQueriesData<InfiniteData<StockItemListResponse>>(
    { queryKey: stockKeys.infiniteLists() },
    (old) => {
      if (!old?.pages?.length) return old;

      const [firstPage, ...restPages] = old.pages;
      if (!firstPage) return old;

      return {
        ...old,
        pages: [
          {
            ...firstPage,
            data: [optimisticItem, ...firstPage.data],
            meta: { ...firstPage.meta, total: firstPage.meta.total + 1 }
          },
          ...restPages
        ]
      };
    }
  );

  if (previousStockOverview && context.tempId) {
    queryClient.setQueryData<DashboardStockOverviewResponse>(
      dashboardKeys.stockOverview(),
      mergeStockOverviewForCreate(
        previousStockOverview,
        newStock,
        context.tempId
      )
    );
  }

  return {
    ...context,
    previousStockOverview,
    previousInfiniteLists
  };
}

export function onSuccessCreateStock(
  queryClient: QueryClient,
  data: StockItemResponse,
  context: StockCreateOptimisticContext | undefined
): void {
  const tempId = context?.tempId;
  if (!tempId) {
    return;
  }

  queryClient.setQueryData<StockItemResponse>(stockKeys.detail(data.id), data);

  queryClient.setQueriesData<StockItemListResponse>(
    { queryKey: stockKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === tempId ? (data as StockItemListItem) : item
        )
      };
    }
  );

  queryClient.setQueriesData<InfiniteData<StockItemListResponse>>(
    { queryKey: stockKeys.infiniteLists() },
    (old) => {
      if (!old?.pages?.length) return old;

      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.map((item) =>
            item.id === tempId ? (data as StockItemListItem) : item
          )
        }))
      };
    }
  );

  queryClient.setQueryData<DashboardStockOverviewResponse>(
    dashboardKeys.stockOverview(),
    (old) => {
      if (!old) return old;

      return {
        ...old,
        criticalItems: old.criticalItems.map((item) => {
          if (item.stockItemId !== tempId) return item;

          const branchRow = data.branchStocks?.find(
            (bs) => bs.branchId === item.branchId
          );

          return {
            ...item,
            stockItemId: data.id,
            stockItemName: data.name,
            assetValue: data.assetValue,
            quantity: branchRow?.quantity ?? item.quantity,
            status:
              branchRow?.status === 'low_stock' ||
              branchRow?.status === 'out_of_stock'
                ? branchRow.status
                : item.status
          };
        })
      };
    }
  );
}

export function onErrorCreateStock(
  queryClient: QueryClient,
  context: StockCreateOptimisticContext | undefined
): void {
  if (context?.previousStockOverview !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.stockOverview(),
      context.previousStockOverview
    );
  }
  onErrorStock(queryClient, undefined, context);
}

export function onSuccessUpdateStock(
  queryClient: QueryClient,
  stockItemId: string,
  data: StockItemResponse
): void {
  queryClient.setQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId),
    data
  );
  patchStockListsAndInfiniteFromDetail(queryClient, data);
}

export type StockDeleteOptimisticContext = StockOptimisticContext & {
  previousInfiniteLists: [
    readonly unknown[],
    InfiniteData<StockItemListResponse> | undefined
  ][];
};

export const onMutateUpdateStock = cacheUtils.onMutateUpdate;

export async function onMutateDeleteStock(
  queryClient: QueryClient,
  stockItemId: string
): Promise<StockDeleteOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: stockKeys.infiniteLists(),
    exact: false
  });
  const previousInfiniteLists = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });

  const context = await cacheUtils.onMutateDelete(queryClient, stockItemId);

  queryClient.setQueriesData<InfiniteData<StockItemListResponse>>(
    { queryKey: stockKeys.infiniteLists() },
    (old) => {
      if (!old?.pages?.length) return old;

      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.filter((item) => item.id !== stockItemId),
          meta: { ...page.meta, total: Math.max(0, page.meta.total - 1) }
        }))
      };
    }
  );

  return {
    ...context,
    previousInfiniteLists
  };
}

export function onErrorStock(
  queryClient: QueryClient,
  stockItemId: string | undefined,
  context:
    | (StockOptimisticContext & {
        previousInfiniteLists?: [
          readonly unknown[],
          InfiniteData<StockItemListResponse> | undefined
        ][];
      })
    | undefined
): void {
  if (context?.previousInfiniteLists) {
    for (const [queryKey, data] of context.previousInfiniteLists) {
      queryClient.setQueryData(queryKey, data);
    }
  }
  if (context) {
    restoreStockListQueriesFromMap(queryClient, context.previousLists);
    if (stockItemId && context.previousDetail) {
      queryClient.setQueryData(
        stockKeys.detail(stockItemId),
        context.previousDetail
      );
    }
  }
}

export function onSettledStock(): void {}

export function onSuccessBranchStockRow(
  queryClient: QueryClient,
  stockItemId: string,
  serverRow: BranchStockResponse
): void {
  queryClient.setQueryData<BranchStockListResponse>(
    stockKeys.branchStockList(stockItemId),
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((row) =>
          row.branchId === serverRow.branchId ? serverRow : row
        )
      };
    }
  );

  queryClient.setQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId),
    (old) => {
      if (!old) return old;

      const branchStocks = (old.branchStocks ?? []).map((bs) =>
        bs.branchId === serverRow.branchId ? serverRow : bs
      );
      const totalQuantity = branchStocks.reduce(
        (sum, b) => sum + b.quantity,
        0
      );

      return {
        ...old,
        totalQuantity,
        branchStocks,
        updatedAt: serverRow.updatedAt
      };
    }
  );

  const detail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  if (detail) {
    patchStockListsAndInfiniteFromDetail(queryClient, detail);
  }
}

export interface BulkRestockOptimisticContext {
  previousLists: [readonly unknown[], StockItemListResponse | undefined][];
  previousDetails: [readonly unknown[], StockItemResponse | undefined][];
  previousBranchStocks: [
    readonly unknown[],
    BranchStockListResponse | undefined
  ][];
  previousStockOverview: DashboardStockOverviewResponse | undefined;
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
  await queryClient.cancelQueries({ queryKey: stockKeys.details() });
  await queryClient.cancelQueries({ queryKey: stockKeys.branchStocks() });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stockOverview() });

  const listsQueries = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  const detailQueries = queryClient.getQueriesData<StockItemResponse>({
    queryKey: stockKeys.details()
  });
  const previousStockOverview =
    queryClient.getQueryData<DashboardStockOverviewResponse>(
      dashboardKeys.stockOverview()
    );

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
  for (const [, stockDetail] of detailQueries) {
    if (!stockDetail || stockDetail.lowStockThreshold === undefined) continue;
    thresholdMap.set(stockDetail.id, stockDetail.lowStockThreshold);
  }

  for (const [queryKey] of listsQueries) {
    const params = queryKey[2] as { branchId?: string } | undefined;
    if (params?.branchId && params.branchId !== variables.branchId) {
      continue;
    }

    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;
      const isBranchScoped = params?.branchId === variables.branchId;
      const newData = old.data.map((item) => {
        const addedQuantity = quantityMap.get(item.id);
        if (addedQuantity === undefined) {
          return item;
        }

        const threshold =
          (item as StockItemListItem & { lowStockThreshold?: number })
            .lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

        if (isBranchScoped) {
          const newQuantity = (item.quantity ?? 0) + addedQuantity;
          const newTotalQuantity =
            item.totalQuantity !== undefined
              ? item.totalQuantity + addedQuantity
              : undefined;

          return {
            ...item,
            quantity: newQuantity,
            status: computeStockStatus(newQuantity, threshold),
            ...(newTotalQuantity !== undefined && {
              totalQuantity: newTotalQuantity
            })
          };
        }

        const newTotalQuantity =
          item.totalQuantity !== undefined
            ? item.totalQuantity + addedQuantity
            : undefined;
        const newQuantity =
          item.quantity !== undefined
            ? item.quantity + addedQuantity
            : undefined;
        const statusQuantity = newTotalQuantity ?? newQuantity;

        if (statusQuantity === undefined) {
          return item;
        }

        return {
          ...item,
          ...(newQuantity !== undefined && { quantity: newQuantity }),
          ...(newTotalQuantity !== undefined && {
            totalQuantity: newTotalQuantity
          }),
          status: computeStockStatus(statusQuantity, threshold)
        };
      });

      return {
        ...old,
        data: newData
      };
    });
  }

  for (const [queryKey] of detailQueries) {
    const stockItemId = queryKey[2] as string | undefined;
    if (!stockItemId) continue;

    const addedQuantity = quantityMap.get(stockItemId);
    if (addedQuantity === undefined) continue;

    const threshold =
      thresholdMap.get(stockItemId) ?? DEFAULT_LOW_STOCK_THRESHOLD;

    queryClient.setQueryData<StockItemResponse>(queryKey, (old) => {
      if (!old) return old;

      const branchStocks = old.branchStocks?.map((branchStock) => {
        if (branchStock.branchId !== variables.branchId) {
          return branchStock;
        }

        const newQuantity = branchStock.quantity + addedQuantity;

        return {
          ...branchStock,
          quantity: newQuantity,
          status: computeStockStatus(newQuantity, threshold)
        };
      });
      const newTotalQuantity =
        old.totalQuantity !== undefined
          ? old.totalQuantity + addedQuantity
          : undefined;

      return {
        ...old,
        ...(newTotalQuantity !== undefined && {
          totalQuantity: newTotalQuantity
        }),
        ...(branchStocks !== undefined && { branchStocks })
      };
    });
  }

  queryClient.setQueryData<DashboardStockOverviewResponse>(
    dashboardKeys.stockOverview(),
    (old) => {
      if (!old) return old;

      let didUpdate = false;
      const counts = { ...old.counts };
      const criticalItems = [...old.criticalItems];

      for (const [stockItemId, addedQuantity] of quantityMap) {
        const criticalIndex = criticalItems.findIndex(
          (item) =>
            item.stockItemId === stockItemId &&
            item.branchId === variables.branchId
        );
        if (criticalIndex < 0) continue;

        const current = criticalItems[criticalIndex];
        if (!current) continue;

        const threshold =
          thresholdMap.get(stockItemId) ?? DEFAULT_LOW_STOCK_THRESHOLD;
        const newQuantity = current.quantity + addedQuantity;
        const newStatus = computeStockStatus(newQuantity, threshold);

        if (newStatus === current.status) {
          criticalItems[criticalIndex] = {
            ...current,
            quantity: newQuantity
          };
          didUpdate = true;
          continue;
        }

        if (current.status === 'out_of_stock') {
          counts.outOfStock = Math.max(0, counts.outOfStock - 1);
        } else if (current.status === 'low_stock') {
          counts.lowStock = Math.max(0, counts.lowStock - 1);
        }

        if (newStatus === 'out_of_stock') {
          counts.outOfStock += 1;
        } else if (newStatus === 'low_stock') {
          counts.lowStock += 1;
        } else {
          counts.available += 1;
        }

        if (newStatus === 'in_stock') {
          criticalItems.splice(criticalIndex, 1);
        } else {
          criticalItems[criticalIndex] = {
            ...current,
            quantity: newQuantity,
            status: newStatus
          };
        }

        didUpdate = true;
      }

      if (!didUpdate) {
        return old;
      }

      return {
        ...old,
        counts,
        criticalItems
      };
    }
  );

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
    previousDetails: detailQueries,
    previousBranchStocks: branchStockQueries,
    previousStockOverview,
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
  for (const [queryKey, previousData] of context.previousDetails) {
    queryClient.setQueryData(queryKey, previousData);
  }
  for (const [queryKey, previousData] of context.previousBranchStocks) {
    queryClient.setQueryData(queryKey, previousData);
  }
  if (context.previousStockOverview !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.stockOverview(),
      context.previousStockOverview
    );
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
  _queryClient: QueryClient,
  _recordExpense?: boolean
): void {
  // No invalidation: optimistic updates in onMutateBulkRestock already reflect
  // the correct state. On success, cache is correct. On error, onErrorBulkRestock
  // rolls back. Refetching would cause unnecessary loading states.
}

export interface BranchStockMutationContext {
  stockItemId: string;
  previousBranchStocks: BranchStockListResponse | undefined;
  previousDetail: StockItemResponse | undefined;
  previousLists: [readonly unknown[], StockItemListResponse | undefined][];
  previousInfiniteLists: [
    readonly unknown[],
    InfiniteData<StockItemListResponse> | undefined
  ][];
  previousStockOverview: DashboardStockOverviewResponse | undefined;
}

function getThresholdFromDetail(detail: StockItemResponse | undefined): number {
  return detail?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
}

export async function onMutateAddBranchStock(
  queryClient: QueryClient,
  stockItemId: string,
  body: AddBranchStockRequest
): Promise<BranchStockMutationContext> {
  await queryClient.cancelQueries({
    queryKey: stockKeys.branchStocks(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.details(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.infiniteLists(),
    exact: false
  });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stockOverview() });

  const previousBranchStocks =
    queryClient.getQueryData<BranchStockListResponse>(
      stockKeys.branchStockList(stockItemId)
    );
  const previousDetail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  const previousLists = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  const previousInfiniteLists = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  const previousStockOverview =
    queryClient.getQueryData<DashboardStockOverviewResponse>(
      dashboardKeys.stockOverview()
    );

  const threshold = getThresholdFromDetail(previousDetail);
  const quantity = body.quantity ?? 0;

  const optimisticBranchStock: BranchStockResponse = {
    id: crypto.randomUUID(),
    stockItemId,
    branchId: body.branchId,
    branchName: '',
    quantity,
    status: computeStockStatus(quantity, threshold),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  queryClient.setQueryData<BranchStockListResponse>(
    stockKeys.branchStockList(stockItemId),
    (old) => {
      if (!old) return { data: [optimisticBranchStock] };

      return { ...old, data: [...old.data, optimisticBranchStock] };
    }
  );

  queryClient.setQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId),
    (old) => {
      if (!old) return old;

      const existingBranches = old.branchStocks ?? [];
      const newTotalQuantity = (old.totalQuantity ?? 0) + quantity;

      return {
        ...old,
        totalQuantity: newTotalQuantity,
        branchStocks: [...existingBranches, optimisticBranchStock]
      };
    }
  );

  for (const [queryKey] of previousLists) {
    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) => {
          if (item.id !== stockItemId) return item;

          const newTotalQuantity =
            item.totalQuantity !== undefined
              ? item.totalQuantity + quantity
              : quantity;

          return {
            ...item,
            totalQuantity: newTotalQuantity,
            status: computeStockStatus(newTotalQuantity, threshold)
          };
        })
      };
    });
  }

  queryClient.setQueriesData<InfiniteData<StockItemListResponse>>(
    { queryKey: stockKeys.infiniteLists() },
    (old) => {
      if (!old?.pages?.length) return old;

      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.map((item) => {
            if (item.id !== stockItemId) return item;

            const newTotalQuantity =
              item.totalQuantity !== undefined
                ? item.totalQuantity + quantity
                : quantity;

            return {
              ...item,
              totalQuantity: newTotalQuantity,
              status: computeStockStatus(newTotalQuantity, threshold)
            };
          })
        }))
      };
    }
  );

  updateStockOverviewForQuantityChange(
    queryClient,
    stockItemId,
    body.branchId,
    quantity,
    threshold
  );

  return {
    stockItemId,
    previousBranchStocks,
    previousDetail,
    previousLists,
    previousInfiniteLists,
    previousStockOverview
  };
}

export function onErrorBranchStockMutation(
  queryClient: QueryClient,
  context: BranchStockMutationContext | undefined
): void {
  if (!context) return;

  queryClient.setQueryData(
    stockKeys.branchStockList(context.stockItemId),
    context.previousBranchStocks
  );

  if (context.previousDetail !== undefined) {
    queryClient.setQueryData(
      stockKeys.detail(context.stockItemId),
      context.previousDetail
    );
  }

  for (const [queryKey, previousData] of context.previousLists) {
    queryClient.setQueryData(queryKey, previousData);
  }

  for (const [queryKey, previousData] of context.previousInfiniteLists) {
    queryClient.setQueryData(queryKey, previousData);
  }

  if (context.previousStockOverview !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.stockOverview(),
      context.previousStockOverview
    );
  }
}

export async function onMutateUpdateBranchStock(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  body: UpdateBranchStockRequest
): Promise<BranchStockMutationContext> {
  await queryClient.cancelQueries({
    queryKey: stockKeys.branchStocks(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.details(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: stockKeys.infiniteLists(),
    exact: false
  });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stockOverview() });

  const previousBranchStocks =
    queryClient.getQueryData<BranchStockListResponse>(
      stockKeys.branchStockList(stockItemId)
    );
  const previousDetail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  const previousLists = queryClient.getQueriesData<StockItemListResponse>({
    queryKey: stockKeys.lists()
  });
  const previousInfiniteLists = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  const previousStockOverview =
    queryClient.getQueryData<DashboardStockOverviewResponse>(
      dashboardKeys.stockOverview()
    );

  const threshold = getThresholdFromDetail(previousDetail);

  const oldBranchQuantity =
    previousBranchStocks?.data.find((bs) => bs.branchId === branchId)
      ?.quantity ?? 0;
  const newQuantity = body.quantity ?? oldBranchQuantity;
  const quantityDelta = newQuantity - oldBranchQuantity;

  queryClient.setQueryData<BranchStockListResponse>(
    stockKeys.branchStockList(stockItemId),
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((bs) => {
          if (bs.branchId !== branchId) return bs;

          return {
            ...bs,
            quantity: newQuantity,
            status: computeStockStatus(newQuantity, threshold)
          };
        })
      };
    }
  );

  queryClient.setQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId),
    (old) => {
      if (!old) return old;

      const newTotalQuantity =
        old.totalQuantity !== undefined
          ? old.totalQuantity + quantityDelta
          : undefined;

      const branchStocks = old.branchStocks?.map((bs) => {
        if (bs.branchId !== branchId) return bs;

        return {
          ...bs,
          quantity: newQuantity,
          status: computeStockStatus(newQuantity, threshold)
        };
      });

      return {
        ...old,
        ...(newTotalQuantity !== undefined && {
          totalQuantity: newTotalQuantity
        }),
        ...(branchStocks !== undefined && { branchStocks })
      };
    }
  );

  for (const [queryKey] of previousLists) {
    const params = queryKey[2] as { branchId?: string } | undefined;

    queryClient.setQueryData<StockItemListResponse>(queryKey, (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) => {
          if (item.id !== stockItemId) return item;

          if (params?.branchId === branchId) {
            return {
              ...item,
              quantity: newQuantity,
              status: computeStockStatus(newQuantity, threshold),
              ...(item.totalQuantity !== undefined && {
                totalQuantity: item.totalQuantity + quantityDelta
              })
            };
          }

          if (item.totalQuantity !== undefined) {
            const updatedTotal = item.totalQuantity + quantityDelta;

            return {
              ...item,
              totalQuantity: updatedTotal,
              ...(item.quantity !== undefined && {
                quantity: item.quantity + quantityDelta
              }),
              status: computeStockStatus(updatedTotal, threshold)
            };
          }

          return item;
        })
      };
    });
  }

  const infiniteQueries = queryClient.getQueriesData<
    InfiniteData<StockItemListResponse>
  >({
    queryKey: stockKeys.infiniteLists()
  });
  for (const [queryKey] of infiniteQueries) {
    const params = queryKey[2] as { branchId?: string } | undefined;

    queryClient.setQueryData<InfiniteData<StockItemListResponse>>(
      queryKey,
      (old) => {
        if (!old?.pages?.length) return old;

        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((item) => {
              if (item.id !== stockItemId) return item;

              if (params?.branchId === branchId) {
                return {
                  ...item,
                  quantity: newQuantity,
                  status: computeStockStatus(newQuantity, threshold),
                  ...(item.totalQuantity !== undefined && {
                    totalQuantity: item.totalQuantity + quantityDelta
                  })
                };
              }

              if (item.totalQuantity !== undefined) {
                const updatedTotal = item.totalQuantity + quantityDelta;

                return {
                  ...item,
                  totalQuantity: updatedTotal,
                  ...(item.quantity !== undefined && {
                    quantity: item.quantity + quantityDelta
                  }),
                  status: computeStockStatus(updatedTotal, threshold)
                };
              }

              return item;
            })
          }))
        };
      }
    );
  }

  updateStockOverviewForQuantityChange(
    queryClient,
    stockItemId,
    branchId,
    newQuantity,
    threshold
  );

  return {
    stockItemId,
    previousBranchStocks,
    previousDetail,
    previousLists,
    previousInfiniteLists,
    previousStockOverview
  };
}

function updateStockOverviewForQuantityChange(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  newQuantity: number,
  threshold: number
): void {
  queryClient.setQueryData<DashboardStockOverviewResponse>(
    dashboardKeys.stockOverview(),
    (old) => {
      if (!old) return old;

      const criticalIndex = old.criticalItems.findIndex(
        (item) => item.stockItemId === stockItemId && item.branchId === branchId
      );

      const detail = queryClient.getQueryData<StockItemResponse>(
        stockKeys.detail(stockItemId)
      );
      const branchName =
        old.branches.find((b) => b.id === branchId)?.name ?? '';
      const stockItemName = detail?.name ?? '';
      const assetValue = String(detail?.assetValue ?? '0');

      const newStatus = computeStockStatus(newQuantity, threshold);

      if (criticalIndex < 0) {
        if (newStatus === 'in_stock') {
          return old;
        }

        const counts = { ...old.counts };
        counts.available = Math.max(0, counts.available - 1);
        if (newStatus === 'out_of_stock') {
          counts.outOfStock += 1;
        } else {
          counts.lowStock += 1;
        }

        const criticalItems = [
          {
            stockItemId,
            stockItemName,
            branchId,
            branchName,
            quantity: newQuantity,
            assetValue,
            status: newStatus
          },
          ...old.criticalItems
        ];

        return { ...old, counts, criticalItems };
      }

      const current = old.criticalItems[criticalIndex];
      if (!current) return old;

      const counts = { ...old.counts };
      const criticalItems = [...old.criticalItems];

      if (newStatus === current.status) {
        criticalItems[criticalIndex] = { ...current, quantity: newQuantity };

        return { ...old, criticalItems };
      }

      if (current.status === 'out_of_stock') {
        counts.outOfStock = Math.max(0, counts.outOfStock - 1);
      } else if (current.status === 'low_stock') {
        counts.lowStock = Math.max(0, counts.lowStock - 1);
      }

      if (newStatus === 'out_of_stock') {
        counts.outOfStock += 1;
      } else if (newStatus === 'low_stock') {
        counts.lowStock += 1;
      } else {
        counts.available += 1;
      }

      if (newStatus === 'in_stock') {
        criticalItems.splice(criticalIndex, 1);
      } else {
        criticalItems[criticalIndex] = {
          ...current,
          quantity: newQuantity,
          status: newStatus
        };
      }

      return { ...old, counts, criticalItems };
    }
  );
}

export function applyOptimisticBranchStockQuantityToOverview(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  newQuantity: number
): void {
  const detail = queryClient.getQueryData<StockItemResponse>(
    stockKeys.detail(stockItemId)
  );
  const threshold = detail?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

  updateStockOverviewForQuantityChange(
    queryClient,
    stockItemId,
    branchId,
    newQuantity,
    threshold
  );
}
