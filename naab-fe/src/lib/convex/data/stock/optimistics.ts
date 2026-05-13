import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticCacheRollback,
  createOptimisticId,
  getConvexQueryArgs,
  getListLimit,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  isOptimisticId,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import type {
  AddBranchStockRequest,
  BulkRestockOptimisticRequest,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  StockItemListItem,
  StockItemListResponse,
  StockItemResponse,
  UpdateBranchStockRequest,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from '@/lib/convex/data/stock/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const STOCK_LIST_QUERY_NAME = getFunctionName(
  convexApi.stockItems.listPageForActiveClinic
);
const DASHBOARD_STOCK_OVERVIEW_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getStockOverviewForActiveClinic
);
const OPTIMISTIC_STOCK_ITEM_ID_PREFIX = 'optimistic-stock-item:';
const OPTIMISTIC_BRANCH_STOCK_ID_PREFIX = 'optimistic-branch-stock:';
const DEFAULT_LOW_STOCK_THRESHOLD = 5;

type StockStatus = StockItemListItem['status'];
type BranchStock = StockItemResponse['branchStocks'][number];
interface DashboardStockOverview {
  counts: {
    total: number;
    available: number;
    lowStock: number;
    outOfStock: number;
  };
  criticalItems: Array<{
    stockItemId: string;
    stockItemName: string;
    branchId: string;
    branchName: string;
    quantity: number;
    assetValue: string;
    status: StockStatus;
  }>;
  branches: Array<{
    id: string;
    name: string;
    code: string;
    address: string | null;
  }>;
}

export interface OptimisticStockItemSnapshot {
  optimisticStockItem: StockItemResponse | null;
  rollback: () => void;
}

export interface OptimisticStockQuantitySnapshot {
  rollback: () => void;
}

function createOptimisticStockItemId(): StockItemResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_STOCK_ITEM_ID_PREFIX
  ) as StockItemResponse['id'];
}

function createOptimisticBranchStockId(
  stockItemId: string,
  branchId: string
): BranchStock['id'] {
  return createOptimisticId(
    `${OPTIMISTIC_BRANCH_STOCK_ID_PREFIX}${stockItemId}:${branchId}:`
  ) as BranchStock['id'];
}

export function isOptimisticStockItemId(
  id: string | null | undefined
): boolean {
  return isOptimisticId(id, OPTIMISTIC_STOCK_ITEM_ID_PREFIX);
}

function statusFromQuantity(
  quantity: number,
  lowStockThreshold: number
): StockStatus {
  if (quantity <= 0) {
    return 'out_of_stock';
  }
  if (quantity <= lowStockThreshold) {
    return 'low_stock';
  }

  return 'in_stock';
}

function getLowStockThreshold(
  stockItem: Pick<StockItemListItem, 'lowStockThreshold'>
): number {
  return stockItem.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
}

function matchesStockSearch(
  item: Pick<StockItemListItem, 'name' | 'description'>,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [item.name, item.description ?? '']
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

function matchesStockListArgs(
  item: StockItemListItem,
  args: GetStockItemsQueryParams,
  isExistingListItem: boolean
): boolean {
  if (!matchesStockSearch(item, args.search)) {
    return false;
  }
  if (args.status !== undefined && item.status !== args.status) {
    return false;
  }
  if (args.excludeOutOfStock === 'true' && item.quantity <= 0) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
}

function sortStockListData(
  data: StockItemListItem[],
  args: GetStockItemsQueryParams
): StockItemListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) => {
    switch (sortBy) {
      case 'name':
        return compareOptionalStrings(left.name, right.name, sortOrder);
      case 'quantity':
        return compareNumbersByOrder(left.quantity, right.quantity, sortOrder);
      case 'assetValue':
        return compareNumbersByOrder(
          Number(left.assetValue) || 0,
          Number(right.assetValue) || 0,
          sortOrder
        );
      case 'updatedAt':
        return compareNumbersByOrder(
          Date.parse(left.updatedAt),
          Date.parse(right.updatedAt),
          sortOrder
        );
      case 'createdAt':
      default:
        return compareNumbersByOrder(
          Date.parse(left.createdAt),
          Date.parse(right.createdAt),
          sortOrder
        );
    }
  });
}

function getBranchQuantity(
  stockItem: StockItemResponse,
  branchId: string
): number {
  return (
    stockItem.branchStocks.find(
      (branchStock) => branchStock.branchId === branchId
    )?.quantity ?? 0
  );
}

function getTotalQuantity(stockItem: StockItemResponse): number {
  if (stockItem.branchStocks.length > 0) {
    return stockItem.branchStocks.reduce(
      (sum, branchStock) => sum + branchStock.quantity,
      0
    );
  }

  return stockItem.totalQuantity ?? stockItem.quantity;
}

function toStockListItem(
  stockItem: StockItemResponse,
  args: GetStockItemsQueryParams
): StockItemListItem {
  const totalQuantity = getTotalQuantity(stockItem);
  const quantity = args.branchId
    ? getBranchQuantity(stockItem, args.branchId)
    : totalQuantity;
  const lowStockThreshold = getLowStockThreshold(stockItem);

  return {
    id: stockItem.id,
    organizationId: stockItem.organizationId,
    name: stockItem.name,
    quantity,
    totalQuantity,
    lowStockThreshold,
    status: statusFromQuantity(quantity, lowStockThreshold),
    assetValue: stockItem.assetValue,
    imageStorageId: stockItem.imageStorageId,
    imageUrl: stockItem.imageUrl,
    description: stockItem.description,
    tags: stockItem.tags,
    createdAt: stockItem.createdAt,
    updatedAt: stockItem.updatedAt
  };
}

function upsertStockItemInList(
  previous: StockItemListResponse | undefined,
  stockItem: StockItemResponse,
  args: GetStockItemsQueryParams
): StockItemListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const listItem = toStockListItem(stockItem, args);
  const existingIndex = previous.data.findIndex(
    (item) => item.id === stockItem.id
  );
  const shouldInclude = matchesStockListArgs(
    listItem,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== stockItem.id),
          meta: updatePaginatedMetaTotal(previous.meta, -1)
        };
  }

  if (existingIndex === -1 && !isFirstPageArgs(args)) {
    return {
      ...previous,
      meta: updatePaginatedMetaTotal(previous.meta, 1)
    };
  }

  const mergedData =
    existingIndex === -1
      ? [listItem, ...previous.data]
      : previous.data.map((item) =>
          item.id === stockItem.id ? listItem : item
        );
  const limit = getListLimit(
    args,
    previous.meta,
    Math.max(previous.data.length, 1)
  );
  const data = sortStockListData(mergedData, args).slice(0, limit);
  const totalDelta = existingIndex === -1 ? 1 : 0;

  return {
    ...previous,
    data,
    meta:
      totalDelta === 0
        ? previous.meta
        : updatePaginatedMetaTotal(previous.meta, totalDelta)
  };
}

function removeStockItemFromList(
  previous: StockItemListResponse | undefined,
  stockItemId: string
): StockItemListResponse | undefined {
  if (!previous || !previous.data.some((item) => item.id === stockItemId)) {
    return previous;
  }

  return {
    ...previous,
    data: previous.data.filter((item) => item.id !== stockItemId),
    meta: updatePaginatedMetaTotal(previous.meta, -1)
  };
}

function removeStockItemFromDashboardOverview(
  previous: DashboardStockOverview | undefined,
  stockItemId: string,
  args: Record<string, unknown>
): DashboardStockOverview | undefined {
  if (!previous) {
    return previous;
  }

  const scopedBranchId =
    typeof args.branchId === 'string' ? args.branchId : null;
  const matchingCriticalItems = previous.criticalItems.filter(
    (item) =>
      item.stockItemId === stockItemId &&
      (!scopedBranchId || item.branchId === scopedBranchId)
  );
  const branchCount = scopedBranchId ? 1 : previous.branches.length;
  if (branchCount <= 0 && matchingCriticalItems.length === 0) {
    return previous;
  }

  const lowStockCount = matchingCriticalItems.filter(
    (item) => item.status === 'low_stock'
  ).length;
  const outOfStockCount = matchingCriticalItems.filter(
    (item) => item.status === 'out_of_stock'
  ).length;
  const availableCount = Math.max(
    0,
    branchCount - lowStockCount - outOfStockCount
  );

  return {
    ...previous,
    counts: {
      total: Math.max(0, previous.counts.total - branchCount),
      available: Math.max(0, previous.counts.available - availableCount),
      lowStock: Math.max(0, previous.counts.lowStock - lowStockCount),
      outOfStock: Math.max(0, previous.counts.outOfStock - outOfStockCount)
    },
    criticalItems: previous.criticalItems.filter(
      (item) =>
        item.stockItemId !== stockItemId ||
        (scopedBranchId !== null && item.branchId !== scopedBranchId)
    )
  };
}

function replaceStockItemInList(
  previous: StockItemListResponse | undefined,
  optimisticStockItemId: string,
  stockItem: StockItemResponse,
  args: GetStockItemsQueryParams
): StockItemListResponse | undefined {
  const withoutOptimisticStockItem = removeStockItemFromList(
    previous,
    optimisticStockItemId
  );

  return upsertStockItemInList(withoutOptimisticStockItem, stockItem, args);
}

function getStockDetailQueryKey(stockItemId: string) {
  return isLikelyConvexDocumentId(stockItemId)
    ? stockQueries.detail(stockItemId).queryKey
    : null;
}

function getBranchStocksQueryKey(stockItemId: string) {
  return isLikelyConvexDocumentId(stockItemId)
    ? stockQueries.branchStocks(stockItemId).queryKey
    : null;
}

function syncStockItemToCache(
  queryClient: QueryClient,
  stockItem: StockItemResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getStockDetailQueryKey(stockItem.id);
  if (detailQueryKey) {
    const detailUpdater = () => stockItem;
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      detailQueryKey,
      detailUpdater,
      rollbacks
    );
  }

  const branchStocksQueryKey = getBranchStocksQueryKey(stockItem.id);
  if (branchStocksQueryKey) {
    const branchStocksUpdater = () => ({ data: stockItem.branchStocks });
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      branchStocksQueryKey,
      branchStocksUpdater,
      rollbacks
    );
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    const updater = (previous: StockItemListResponse | undefined) =>
      upsertStockItemInList(
        previous,
        stockItem,
        args as GetStockItemsQueryParams
      );

    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      updater,
      rollbacks
    );
  }
}

function removeStockItemFromCacheWithRollback(
  queryClient: QueryClient,
  stockItemId: string,
  rollbacks: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getStockDetailQueryKey(stockItemId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<StockItemResponse | undefined>(
      queryClient,
      detailQueryKey,
      () => undefined,
      rollbacks
    );
  }

  const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);
  if (branchStocksQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<
      { data: BranchStock[] } | undefined
    >(queryClient, branchStocksQueryKey, () => undefined, rollbacks);
  }

  const stockListQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of stockListQueries) {
    setQueryDataWithOptionalOptimisticRollback<StockItemListResponse>(
      queryClient,
      query.queryKey,
      (previous) => removeStockItemFromList(previous, stockItemId),
      rollbacks
    );
  }

  const overviewQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        DASHBOARD_STOCK_OVERVIEW_QUERY_NAME
      )
  });

  for (const query of overviewQueries) {
    const args = getConvexQueryArgs(query.queryKey) ?? {};
    setQueryDataWithOptionalOptimisticRollback<DashboardStockOverview>(
      queryClient,
      query.queryKey,
      (previous) =>
        removeStockItemFromDashboardOverview(previous, stockItemId, args),
      rollbacks
    );
  }
}

function replaceOptimisticStockItemInCache(
  queryClient: QueryClient,
  optimisticStockItemId: string,
  stockItem: StockItemResponse
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    queryClient.setQueryData<StockItemListResponse>(
      query.queryKey,
      (previous) =>
        replaceStockItemInList(
          previous,
          optimisticStockItemId,
          stockItem,
          args as GetStockItemsQueryParams
        )
    );
  }

  syncStockItemToCache(queryClient, stockItem);
}

function getBranchNameFromCachedValue(
  value: unknown,
  branchId: string
): string | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const branchName = getBranchNameFromCachedValue(item, branchId);
      if (branchName) {
        return branchName;
      }
    }

    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  if (value.id === branchId && typeof value.name === 'string') {
    return value.name;
  }

  if (Array.isArray(value.data)) {
    const branchName = getBranchNameFromCachedValue(value.data, branchId);
    if (branchName) {
      return branchName;
    }
  }

  if (Array.isArray(value.branches)) {
    return getBranchNameFromCachedValue(value.branches, branchId);
  }

  return null;
}

function getBranchName(queryClient: QueryClient, branchId: string): string {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isConvexQueryKey(query.queryKey)
  });

  for (const query of queries) {
    const branchName = getBranchNameFromCachedValue(query.state.data, branchId);
    if (branchName) {
      return branchName;
    }
  }

  return '';
}

function addBranchIdsFromCachedValue(
  value: unknown,
  branchIds: Set<string>
): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      addBranchIdsFromCachedValue(item, branchIds);
    }

    return;
  }

  if (!isRecord(value)) {
    return;
  }

  if (typeof value.branchId === 'string') {
    branchIds.add(value.branchId);
  }

  if (Array.isArray(value.branchStocks)) {
    addBranchIdsFromCachedValue(value.branchStocks, branchIds);
  }

  if (Array.isArray(value.data)) {
    addBranchIdsFromCachedValue(value.data, branchIds);
  }
}

function addDashboardOverviewBranchIds(
  queryClient: QueryClient,
  branchIds: Set<string>
): void {
  const overviewQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        DASHBOARD_STOCK_OVERVIEW_QUERY_NAME
      )
  });

  for (const query of overviewQueries) {
    const value = query.state.data;
    if (!isRecord(value) || !Array.isArray(value.branches)) {
      continue;
    }

    for (const branch of value.branches) {
      if (isRecord(branch) && typeof branch.id === 'string') {
        branchIds.add(branch.id);
      }
    }
  }
}

function addStockItemBranchIds(
  queryClient: QueryClient,
  stockItemIds: string[],
  branchIds: Set<string>
): void {
  for (const stockItemId of stockItemIds) {
    const stockItem = getCachedStockItem(queryClient, stockItemId);
    addBranchIdsFromCachedValue(stockItem, branchIds);

    const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);
    if (!branchStocksQueryKey) {
      continue;
    }

    addBranchIdsFromCachedValue(
      queryClient.getQueryData(branchStocksQueryKey),
      branchIds
    );
  }
}

function getBulkRestockTargetBranchIds(
  queryClient: QueryClient,
  body: BulkRestockOptimisticRequest
): string[] {
  if (!body.allBranches) {
    return body.branchId ? [body.branchId] : [];
  }

  if (body.branchIds?.length) {
    return [...new Set(body.branchIds.filter((branchId) => !!branchId))];
  }

  const branchIds = new Set<string>();
  addDashboardOverviewBranchIds(queryClient, branchIds);
  addStockItemBranchIds(
    queryClient,
    body.items.map((item) => item.stockItemId),
    branchIds
  );

  return [...branchIds];
}

function buildOptimisticBranchStocks(
  queryClient: QueryClient,
  stockItemId: string,
  branchStocks: CreateStockItemRequest['branchStocks'] | undefined,
  lowStockThreshold: number,
  nowIso: string
): BranchStock[] {
  return (branchStocks ?? [])
    .filter((branchStock) => branchStock.quantity > 0)
    .map((branchStock) => ({
      id: createOptimisticBranchStockId(stockItemId, branchStock.branchId),
      stockItemId: stockItemId as BranchStock['stockItemId'],
      branchId: branchStock.branchId,
      branchName: getBranchName(queryClient, branchStock.branchId),
      quantity: branchStock.quantity,
      status: statusFromQuantity(branchStock.quantity, lowStockThreshold),
      createdAt: nowIso,
      updatedAt: nowIso
    }));
}

function buildOptimisticStockItem(
  queryClient: QueryClient,
  body: CreateStockItemRequest
): StockItemResponse {
  const nowIso = new Date().toISOString();
  const stockItemId = createOptimisticStockItemId();
  const lowStockThreshold =
    body.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  const branchStocks = buildOptimisticBranchStocks(
    queryClient,
    stockItemId,
    body.branchStocks,
    lowStockThreshold,
    nowIso
  );
  const totalQuantity = branchStocks.reduce(
    (sum, branchStock) => sum + branchStock.quantity,
    0
  );

  return {
    id: stockItemId,
    organizationId: '' as StockItemResponse['organizationId'],
    name: body.name.trim(),
    quantity: totalQuantity,
    totalQuantity,
    lowStockThreshold,
    status: statusFromQuantity(totalQuantity, lowStockThreshold),
    assetValue: String(body.assetValue ?? 0),
    imageStorageId: body.imageStorageId ?? null,
    imageUrl: null,
    description: normalizeOptionalText(body.description),
    tags: null,
    unit: normalizeOptionalText(body.unit),
    isActive: body.isActive ?? true,
    branchStocks,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function getCachedStockDetail(
  queryClient: QueryClient,
  stockItemId: string
): StockItemResponse | null {
  const detailQueryKey = getStockDetailQueryKey(stockItemId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<StockItemResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  return null;
}

function getCachedStockListItem(
  queryClient: QueryClient,
  stockItemId: string
): StockItemListItem | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<StockItemListResponse>(
      query.queryKey
    );
    const stockItem = list?.data.find((item) => item.id === stockItemId);
    if (stockItem) {
      return stockItem;
    }
  }

  return null;
}

function getCachedStockItem(
  queryClient: QueryClient,
  stockItemId: string
): StockItemResponse | StockItemListItem | null {
  return (
    getCachedStockDetail(queryClient, stockItemId) ??
    getCachedStockListItem(queryClient, stockItemId)
  );
}

function applyStockItemUpdateToDetail(
  stockItem: StockItemResponse,
  body: UpdateStockItemRequest
): StockItemResponse {
  const lowStockThreshold =
    body.lowStockThreshold === undefined
      ? getLowStockThreshold(stockItem)
      : body.lowStockThreshold;
  const branchStocks = stockItem.branchStocks.map((branchStock) => ({
    ...branchStock,
    status: statusFromQuantity(branchStock.quantity, lowStockThreshold),
    updatedAt: new Date().toISOString()
  }));
  const quantity = stockItem.quantity;

  return {
    ...stockItem,
    name: body.name === undefined ? stockItem.name : body.name.trim(),
    unit:
      body.unit === undefined
        ? stockItem.unit
        : normalizeOptionalText(body.unit),
    description:
      body.description === undefined
        ? stockItem.description
        : normalizeOptionalText(body.description),
    imageStorageId:
      body.imageStorageId === undefined
        ? stockItem.imageStorageId
        : body.imageStorageId,
    imageUrl:
      body.imageStorageId === undefined
        ? stockItem.imageUrl
        : stockItem.imageUrl,
    isActive: body.isActive === undefined ? stockItem.isActive : body.isActive,
    lowStockThreshold,
    assetValue:
      body.assetValue === undefined
        ? stockItem.assetValue
        : String(body.assetValue),
    status: statusFromQuantity(quantity, lowStockThreshold),
    branchStocks,
    updatedAt: new Date().toISOString()
  };
}

function applyStockItemUpdateToListItem(
  item: StockItemListItem,
  body: UpdateStockItemRequest
): StockItemListItem {
  const lowStockThreshold =
    body.lowStockThreshold === undefined
      ? getLowStockThreshold(item)
      : body.lowStockThreshold;

  return {
    ...item,
    name: body.name === undefined ? item.name : body.name.trim(),
    description:
      body.description === undefined
        ? item.description
        : normalizeOptionalText(body.description),
    imageStorageId:
      body.imageStorageId === undefined
        ? item.imageStorageId
        : body.imageStorageId,
    imageUrl: body.imageStorageId === undefined ? item.imageUrl : item.imageUrl,
    lowStockThreshold,
    assetValue:
      body.assetValue === undefined ? item.assetValue : String(body.assetValue),
    status: statusFromQuantity(item.quantity, lowStockThreshold),
    updatedAt: new Date().toISOString()
  };
}

function updateStockItemInList(
  previous: StockItemListResponse | undefined,
  stockItemId: string,
  body: UpdateStockItemRequest,
  args: GetStockItemsQueryParams
): StockItemListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === stockItemId
  );
  if (existingIndex === -1) {
    return previous;
  }

  const updatedItem = applyStockItemUpdateToListItem(
    previous.data[existingIndex],
    body
  );
  const shouldInclude = matchesStockListArgs(updatedItem, args, true);
  if (!shouldInclude) {
    return {
      ...previous,
      data: previous.data.filter((item) => item.id !== stockItemId),
      meta: updatePaginatedMetaTotal(previous.meta, -1)
    };
  }

  return {
    ...previous,
    data: sortStockListData(
      previous.data.map((item) =>
        item.id === stockItemId ? updatedItem : item
      ),
      args
    )
  };
}

function updateStockItemFieldsInCache(
  queryClient: QueryClient,
  stockItemId: string,
  body: UpdateStockItemRequest,
  rollbacks: OptimisticCacheRollback[]
): StockItemResponse | null {
  let optimisticStockItem: StockItemResponse | null = null;
  const detailQueryKey = getStockDetailQueryKey(stockItemId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<StockItemResponse>(
      queryClient,
      detailQueryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        optimisticStockItem = applyStockItemUpdateToDetail(previous, body);

        return optimisticStockItem;
      },
      rollbacks
    );
  }

  const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);
  if (branchStocksQueryKey && body.lowStockThreshold !== undefined) {
    setQueryDataWithOptionalOptimisticRollback<{ data: BranchStock[] }>(
      queryClient,
      branchStocksQueryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        return {
          data: previous.data.map((branchStock) => ({
            ...branchStock,
            status: statusFromQuantity(
              branchStock.quantity,
              body.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD
            )
          }))
        };
      },
      rollbacks
    );
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    setQueryDataWithOptionalOptimisticRollback<StockItemListResponse>(
      queryClient,
      query.queryKey,
      (previous) =>
        updateStockItemInList(
          previous,
          stockItemId,
          body,
          args as GetStockItemsQueryParams
        ),
      rollbacks
    );
  }

  return optimisticStockItem;
}

function createNoopStockItemSnapshot(): OptimisticStockItemSnapshot {
  return {
    optimisticStockItem: null,
    rollback: () => undefined
  };
}

function createNoopQuantitySnapshot(): OptimisticStockQuantitySnapshot {
  return {
    rollback: () => undefined
  };
}

function getExistingBranchStock(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string
): BranchStock | null {
  const detail = getCachedStockDetail(queryClient, stockItemId);
  const detailBranchStock = detail?.branchStocks.find(
    (branchStock) => branchStock.branchId === branchId
  );
  if (detailBranchStock) {
    return detailBranchStock;
  }

  const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);
  const list = branchStocksQueryKey
    ? queryClient.getQueryData<{ data: BranchStock[] }>(branchStocksQueryKey)
    : undefined;

  return (
    list?.data.find((branchStock) => branchStock.branchId === branchId) ?? null
  );
}

function getCachedBranchQuantity(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string
): number | null {
  const branchStock = getExistingBranchStock(
    queryClient,
    stockItemId,
    branchId
  );
  if (branchStock) {
    return branchStock.quantity;
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (args?.branchId !== branchId) {
      continue;
    }

    const list = queryClient.getQueryData<StockItemListResponse>(
      query.queryKey
    );
    const stockItem = list?.data.find((item) => item.id === stockItemId);
    if (stockItem) {
      return stockItem.quantity;
    }
  }

  return null;
}

function buildOptimisticBranchStock(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  quantity: number,
  lowStockThreshold: number
): BranchStock {
  const existing = getExistingBranchStock(queryClient, stockItemId, branchId);
  const nowIso = new Date().toISOString();

  return {
    id: existing?.id ?? createOptimisticBranchStockId(stockItemId, branchId),
    stockItemId: stockItemId as BranchStock['stockItemId'],
    branchId,
    branchName: existing?.branchName ?? getBranchName(queryClient, branchId),
    quantity,
    status: statusFromQuantity(quantity, lowStockThreshold),
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso
  };
}

function upsertBranchStock(
  branchStocks: BranchStock[],
  branchStock: BranchStock
): BranchStock[] {
  const existingIndex = branchStocks.findIndex(
    (item) => item.branchId === branchStock.branchId
  );
  const data =
    existingIndex === -1
      ? [...branchStocks, branchStock]
      : branchStocks.map((item) =>
          item.branchId === branchStock.branchId ? branchStock : item
        );

  return [...data].sort((left, right) =>
    left.branchName.localeCompare(right.branchName)
  );
}

function updateDetailQuantity(
  stockItem: StockItemResponse,
  branchStock: BranchStock
): StockItemResponse {
  const branchStocks = upsertBranchStock(stockItem.branchStocks, branchStock);
  const totalQuantity = branchStocks.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const lowStockThreshold = getLowStockThreshold(stockItem);

  return {
    ...stockItem,
    quantity: totalQuantity,
    totalQuantity,
    status: statusFromQuantity(totalQuantity, lowStockThreshold),
    branchStocks,
    updatedAt: branchStock.updatedAt
  };
}

function updateListItemQuantity(
  item: StockItemListItem,
  args: GetStockItemsQueryParams,
  branchId: string,
  previousBranchQuantity: number,
  nextBranchQuantity: number
): StockItemListItem {
  const delta = nextBranchQuantity - previousBranchQuantity;
  const isScopedToUpdatedBranch = args.branchId === branchId;
  const isAggregateList = !args.branchId;
  const quantity = isAggregateList
    ? item.quantity + delta
    : isScopedToUpdatedBranch
      ? nextBranchQuantity
      : item.quantity;
  const totalQuantity = item.totalQuantity + delta;
  const lowStockThreshold = getLowStockThreshold(item);

  return {
    ...item,
    quantity,
    totalQuantity,
    status: statusFromQuantity(quantity, lowStockThreshold),
    updatedAt: new Date().toISOString()
  };
}

function updateStockQuantityInList(
  queryClient: QueryClient,
  previous: StockItemListResponse | undefined,
  stockItem: StockItemResponse | StockItemListItem | null,
  stockItemId: string,
  branchId: string,
  previousBranchQuantity: number,
  nextBranchQuantity: number,
  args: GetStockItemsQueryParams
): StockItemListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === stockItemId
  );

  if (existingIndex === -1) {
    if (
      !stockItem ||
      !('branchStocks' in stockItem) ||
      !isFirstPageArgs(args)
    ) {
      return previous;
    }

    const branchStock = buildOptimisticBranchStock(
      queryClient,
      stockItemId,
      branchId,
      nextBranchQuantity,
      getLowStockThreshold(stockItem)
    );
    const updatedStockItem = updateDetailQuantity(stockItem, branchStock);

    return upsertStockItemInList(previous, updatedStockItem, args);
  }

  const updatedItem = updateListItemQuantity(
    previous.data[existingIndex],
    args,
    branchId,
    previousBranchQuantity,
    nextBranchQuantity
  );
  const shouldInclude = matchesStockListArgs(updatedItem, args, true);
  if (!shouldInclude) {
    return {
      ...previous,
      data: previous.data.filter((item) => item.id !== stockItemId),
      meta: updatePaginatedMetaTotal(previous.meta, -1)
    };
  }

  return {
    ...previous,
    data: sortStockListData(
      previous.data.map((item) =>
        item.id === stockItemId ? updatedItem : item
      ),
      args
    )
  };
}

function getOverviewStatusCountKey(
  status: StockStatus
): 'available' | 'lowStock' | 'outOfStock' {
  switch (status) {
    case 'low_stock':
      return 'lowStock';
    case 'out_of_stock':
      return 'outOfStock';
    case 'in_stock':
    default:
      return 'available';
  }
}

function sortCriticalItems(
  criticalItems: DashboardStockOverview['criticalItems']
) {
  return [...criticalItems].sort((left, right) => {
    if (left.status !== right.status) {
      return left.status === 'out_of_stock' ? -1 : 1;
    }
    if (left.quantity !== right.quantity) {
      return left.quantity - right.quantity;
    }

    return left.stockItemName.localeCompare(right.stockItemName);
  });
}

function updateDashboardOverviewQuantity(
  previous: DashboardStockOverview | undefined,
  stockItem: StockItemResponse | StockItemListItem | null,
  stockItemId: string,
  branchId: string,
  nextBranchQuantity: number,
  args: Record<string, unknown>
): DashboardStockOverview | undefined {
  if (!previous) {
    return previous;
  }
  if (previous.counts.total === 0 && previous.branches.length === 0) {
    return previous;
  }
  if (typeof args.branchId === 'string' && args.branchId !== branchId) {
    return previous;
  }

  const existingIndex = previous.criticalItems.findIndex(
    (item) => item.stockItemId === stockItemId && item.branchId === branchId
  );
  const threshold = stockItem
    ? getLowStockThreshold(stockItem)
    : DEFAULT_LOW_STOCK_THRESHOLD;
  const nextStatus = statusFromQuantity(nextBranchQuantity, threshold);
  const nextStatusKey = getOverviewStatusCountKey(nextStatus);

  if (existingIndex === -1 && nextStatus === 'in_stock') {
    return previous;
  }
  if (!stockItem && existingIndex === -1) {
    return previous;
  }

  const previousStatus =
    existingIndex === -1
      ? 'in_stock'
      : previous.criticalItems[existingIndex].status;
  const previousStatusKey = getOverviewStatusCountKey(previousStatus);
  const counts = { ...previous.counts };
  if (previousStatusKey !== nextStatusKey) {
    counts[previousStatusKey] = Math.max(0, counts[previousStatusKey] - 1);
    counts[nextStatusKey] += 1;
  }

  const criticalItems =
    nextStatus === 'in_stock'
      ? previous.criticalItems.filter(
          (item) =>
            !(item.stockItemId === stockItemId && item.branchId === branchId)
        )
      : previous.criticalItems.map((item, index) => {
          if (index !== existingIndex) {
            return item;
          }

          return {
            ...item,
            stockItemName: stockItem?.name ?? item.stockItemName,
            quantity: nextBranchQuantity,
            assetValue: stockItem?.assetValue ?? item.assetValue,
            status: nextStatus
          };
        });

  if (existingIndex === -1 && nextStatus !== 'in_stock' && stockItem) {
    const branch = previous.branches.find((item) => item.id === branchId);
    criticalItems.push({
      stockItemId,
      stockItemName: stockItem.name,
      branchId,
      branchName: branch?.name ?? '',
      quantity: nextBranchQuantity,
      assetValue: stockItem.assetValue,
      status: nextStatus
    });
  }

  return {
    ...previous,
    counts,
    criticalItems: sortCriticalItems(criticalItems)
  };
}

function applyBranchQuantityChange(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  nextBranchQuantity: number,
  rollbacks: OptimisticCacheRollback[]
): void {
  const stockItem = getCachedStockItem(queryClient, stockItemId);
  const lowStockThreshold = stockItem
    ? getLowStockThreshold(stockItem)
    : DEFAULT_LOW_STOCK_THRESHOLD;
  const previousBranchQuantity =
    getCachedBranchQuantity(queryClient, stockItemId, branchId) ?? 0;
  const branchStock = buildOptimisticBranchStock(
    queryClient,
    stockItemId,
    branchId,
    nextBranchQuantity,
    lowStockThreshold
  );
  const detailQueryKey = getStockDetailQueryKey(stockItemId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<StockItemResponse>(
      queryClient,
      detailQueryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        return updateDetailQuantity(previous, branchStock);
      },
      rollbacks
    );
  }

  const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);
  if (branchStocksQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<{ data: BranchStock[] }>(
      queryClient,
      branchStocksQueryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        return {
          data: upsertBranchStock(previous.data, branchStock)
        };
      },
      rollbacks
    );
  }

  const stockListQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STOCK_LIST_QUERY_NAME)
  });

  for (const query of stockListQueries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    setQueryDataWithOptionalOptimisticRollback<StockItemListResponse>(
      queryClient,
      query.queryKey,
      (previous) =>
        updateStockQuantityInList(
          queryClient,
          previous,
          stockItem,
          stockItemId,
          branchId,
          previousBranchQuantity,
          nextBranchQuantity,
          args as GetStockItemsQueryParams
        ),
      rollbacks
    );
  }

  const overviewQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        DASHBOARD_STOCK_OVERVIEW_QUERY_NAME
      )
  });

  for (const query of overviewQueries) {
    const args = getConvexQueryArgs(query.queryKey) ?? {};
    setQueryDataWithOptionalOptimisticRollback<DashboardStockOverview>(
      queryClient,
      query.queryKey,
      (previous) =>
        updateDashboardOverviewQuantity(
          previous,
          stockItem,
          stockItemId,
          branchId,
          nextBranchQuantity,
          args
        ),
      rollbacks
    );
  }
}

export function applyOptimisticStockItemCreate(
  queryClient: QueryClient,
  body: CreateStockItemRequest
): OptimisticStockItemSnapshot {
  const optimisticStockItem = buildOptimisticStockItem(queryClient, body);
  const rollbacks: OptimisticCacheRollback[] = [];

  syncStockItemToCache(queryClient, optimisticStockItem, rollbacks);

  return {
    optimisticStockItem,
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function replaceOptimisticStockItemCreate(
  queryClient: QueryClient,
  snapshot: OptimisticStockItemSnapshot,
  data: CreateStockItemResponse
): void {
  if (!snapshot.optimisticStockItem) {
    return;
  }

  snapshot.rollback();
  replaceOptimisticStockItemInCache(
    queryClient,
    snapshot.optimisticStockItem.id,
    data
  );
}

export function applyOptimisticStockItemUpdate(
  queryClient: QueryClient,
  stockItemId: string,
  body: UpdateStockItemRequest
): OptimisticStockItemSnapshot {
  if (!getCachedStockItem(queryClient, stockItemId)) {
    return createNoopStockItemSnapshot();
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  const optimisticStockItem = updateStockItemFieldsInCache(
    queryClient,
    stockItemId,
    body,
    rollbacks
  );

  return {
    optimisticStockItem,
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function replaceOptimisticStockItemUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticStockItemSnapshot,
  data: UpdateStockItemResponse
): void {
  syncStockItemToCache(queryClient, data);
}

export function applyOptimisticStockItemDelete(
  queryClient: QueryClient,
  stockItemId: string
): OptimisticStockQuantitySnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  removeStockItemFromCacheWithRollback(queryClient, stockItemId, rollbacks);

  return rollbacks.length > 0
    ? { rollback: createOptimisticCacheRollback(queryClient, rollbacks) }
    : createNoopQuantitySnapshot();
}

export function applyOptimisticBranchStockAdd(
  queryClient: QueryClient,
  stockItemId: string,
  body: AddBranchStockRequest
): OptimisticStockQuantitySnapshot {
  const previousQuantity =
    getCachedBranchQuantity(queryClient, stockItemId, body.branchId) ?? 0;
  const rollbacks: OptimisticCacheRollback[] = [];

  applyBranchQuantityChange(
    queryClient,
    stockItemId,
    body.branchId,
    previousQuantity + body.quantity,
    rollbacks
  );

  return rollbacks.length > 0
    ? { rollback: createOptimisticCacheRollback(queryClient, rollbacks) }
    : createNoopQuantitySnapshot();
}

export function applyOptimisticBranchStockUpdate(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string,
  body: UpdateBranchStockRequest
): OptimisticStockQuantitySnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  applyBranchQuantityChange(
    queryClient,
    stockItemId,
    branchId,
    body.quantity,
    rollbacks
  );

  return rollbacks.length > 0
    ? { rollback: createOptimisticCacheRollback(queryClient, rollbacks) }
    : createNoopQuantitySnapshot();
}

export function applyOptimisticBulkRestock(
  queryClient: QueryClient,
  body: BulkRestockOptimisticRequest
): OptimisticStockQuantitySnapshot {
  const targetBranchIds = getBulkRestockTargetBranchIds(queryClient, body);
  if (targetBranchIds.length === 0) {
    return createNoopQuantitySnapshot();
  }

  const rollbacks: OptimisticCacheRollback[] = [];

  for (const item of body.items) {
    if (item.quantity <= 0) {
      continue;
    }

    for (const branchId of targetBranchIds) {
      const previousQuantity =
        getCachedBranchQuantity(queryClient, item.stockItemId, branchId) ?? 0;
      applyBranchQuantityChange(
        queryClient,
        item.stockItemId,
        branchId,
        previousQuantity + item.quantity,
        rollbacks
      );
    }
  }

  return rollbacks.length > 0
    ? { rollback: createOptimisticCacheRollback(queryClient, rollbacks) }
    : createNoopQuantitySnapshot();
}
