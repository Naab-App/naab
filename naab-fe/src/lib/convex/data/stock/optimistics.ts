import { api as convexApi } from '@/lib/convex/api';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import type {
  AddBranchStockRequest,
  BranchStockListResponse,
  BranchStockResponse,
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
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  getConvexQueryArgs,
  getListLimit,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  syncEntityInConvexListQueries,
  updateMatchingConvexQueryData,
  updatePaginatedMetaTotal
} from '@/lib/convex/optimistics';
import {
  applyStatImpacts,
  buildExpenseImpacts,
  mergeStatSnapshotIntoRollback
} from '@/lib/convex/data/statistics/optimistics';
import { parseMoneyAmount } from '@naab/shared/financial-stats';
import { resolveStockStatus } from '@naab/shared/stock';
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
interface OptimisticStockItemSnapshot {
  optimisticStockItem: StockItemResponse | null;
  rollback: () => void;
}
interface OptimisticStockQuantitySnapshot {
  rollback: () => void;
}

type StockRollbacks = OptimisticCacheRollback[] | undefined;

function updateStockLists(
  queryClient: QueryClient,
  updater: (
    previous: StockItemListResponse | undefined,
    args: GetStockItemsQueryParams
  ) => StockItemListResponse | undefined,
  rollbacks?: StockRollbacks
): void {
  updateMatchingConvexQueryData<StockItemListResponse>(
    queryClient,
    STOCK_LIST_QUERY_NAME,
    (previous, args) =>
      args ? updater(previous, args as GetStockItemsQueryParams) : previous,
    rollbacks
  );
}

function updateDashboardOverviews(
  queryClient: QueryClient,
  updater: (
    previous: DashboardStockOverview | undefined,
    args: Record<string, unknown>
  ) => DashboardStockOverview | undefined,
  rollbacks?: StockRollbacks
): void {
  updateMatchingConvexQueryData<DashboardStockOverview>(
    queryClient,
    DASHBOARD_STOCK_OVERVIEW_QUERY_NAME,
    (previous, args) => updater(previous, args ?? {}),
    rollbacks
  );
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

function patchStockDetail(
  queryClient: QueryClient,
  stockItemId: string,
  updater: (previous: StockItemResponse) => StockItemResponse,
  rollbacks?: StockRollbacks
): void {
  const queryKey = getStockDetailQueryKey(stockItemId);
  if (!queryKey) {
    return;
  }
  setQueryDataWithOptionalOptimisticRollback<StockItemResponse>(
    queryClient,
    queryKey,
    (previous) => (previous ? updater(previous) : previous),
    rollbacks
  );
}

function patchBranchStocksData(
  queryClient: QueryClient,
  stockItemId: string,
  updater: (previous: { data: BranchStock[] }) => { data: BranchStock[] },
  rollbacks?: StockRollbacks
): void {
  const queryKey = getBranchStocksQueryKey(stockItemId);
  if (!queryKey) {
    return;
  }
  setQueryDataWithOptionalOptimisticRollback<{ data: BranchStock[] }>(
    queryClient,
    queryKey,
    (previous) => (previous ? updater(previous) : previous),
    rollbacks
  );
}

function quantitySnapshot(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): OptimisticStockQuantitySnapshot {
  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

function walkCachedNodes(
  value: unknown,
  visit: (node: Record<string, unknown>) => void
): void {
  if (Array.isArray(value)) {
    for (const entry of value) {
      walkCachedNodes(entry, visit);
    }

    return;
  }
  if (!isRecord(value)) {
    return;
  }
  visit(value);
  if (Array.isArray(value.data)) {
    walkCachedNodes(value.data, visit);
  }
  if (Array.isArray(value.branchStocks)) {
    walkCachedNodes(value.branchStocks, visit);
  }
  if (Array.isArray(value.branches)) {
    walkCachedNodes(value.branches, visit);
  }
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

  return (
    !needle ||
    [item.name, item.description ?? ''].join(' ').toLowerCase().includes(needle)
  );
}

function matchesStockListArgs(
  item: StockItemListItem,
  args: GetStockItemsQueryParams,
  isExistingListItem: boolean
): boolean {
  return (
    matchesStockSearch(item, args.search) &&
    (args.status === undefined || item.status === args.status) &&
    (args.excludeOutOfStock !== 'true' || item.quantity > 0) &&
    (!args.filter || isExistingListItem)
  );
}

const STOCK_LIST_SORTERS: Record<
  NonNullable<GetStockItemsQueryParams['sortBy']> | 'createdAt',
  (
    left: StockItemListItem,
    right: StockItemListItem,
    order: 'asc' | 'desc'
  ) => number
> = {
  name: (left, right, order) =>
    compareOptionalStrings(left.name, right.name, order),
  quantity: (left, right, order) =>
    compareNumbersByOrder(left.quantity, right.quantity, order),
  assetValue: (left, right, order) =>
    compareNumbersByOrder(
      Number(left.assetValue) || 0,
      Number(right.assetValue) || 0,
      order
    ),
  updatedAt: (left, right, order) =>
    compareNumbersByOrder(
      Date.parse(left.updatedAt),
      Date.parse(right.updatedAt),
      order
    ),
  createdAt: (left, right, order) =>
    compareNumbersByOrder(
      Date.parse(left.createdAt),
      Date.parse(right.createdAt),
      order
    )
};

function sortStockListData(
  data: StockItemListItem[],
  args: GetStockItemsQueryParams
): StockItemListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';
  const compare = STOCK_LIST_SORTERS[sortBy] ?? STOCK_LIST_SORTERS.createdAt;

  return [...data].sort((left, right) => compare(left, right, sortOrder));
}

function finalizeFilteredListItem(
  previous: StockItemListResponse,
  stockItemId: string,
  updatedItem: StockItemListItem,
  args: GetStockItemsQueryParams
): StockItemListResponse {
  if (!matchesStockListArgs(updatedItem, args, true)) {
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
  return stockItem.branchStocks.length > 0
    ? stockItem.branchStocks.reduce(
        (sum, branchStock) => sum + branchStock.quantity,
        0
      )
    : (stockItem.totalQuantity ?? stockItem.quantity);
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
    status: resolveStockStatus(quantity, lowStockThreshold),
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
  if (!previous) return previous;
  const listItem = toStockListItem(stockItem, args);
  const existingIndex = previous.data.findIndex(
    (item) => item.id === stockItem.id
  );
  if (!matchesStockListArgs(listItem, args, existingIndex !== -1)) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== stockItem.id),
          meta: updatePaginatedMetaTotal(previous.meta, -1)
        };
  }
  if (existingIndex === -1 && !isFirstPageArgs(args)) {
    return { ...previous, meta: updatePaginatedMetaTotal(previous.meta, 1) };
  }
  const mergedData =
    existingIndex === -1
      ? [listItem, ...previous.data]
      : previous.data.map((item) =>
          item.id === stockItem.id ? listItem : item
        );
  const data = sortStockListData(mergedData, args).slice(
    0,
    getListLimit(args, previous.meta, Math.max(previous.data.length, 1))
  );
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

function syncStockItemToCacheWithRollbacks(
  queryClient: QueryClient,
  stockItem: StockItemResponse,
  rollbacks?: StockRollbacks
): void {
  const detailQueryKey = getStockDetailQueryKey(stockItem.id);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      detailQueryKey,
      () => stockItem,
      rollbacks
    );
  }
  const branchStocksQueryKey = getBranchStocksQueryKey(stockItem.id);
  if (branchStocksQueryKey) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      branchStocksQueryKey,
      () => ({ data: stockItem.branchStocks }),
      rollbacks
    );
  }
  updateStockLists(
    queryClient,
    (previous, args) => upsertStockItemInList(previous, stockItem, args),
    rollbacks
  );
}

function getBranchName(queryClient: QueryClient, branchId: string): string {
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) => isConvexQueryKey(entry.queryKey)
  })) {
    let branchName: string | null = null;
    walkCachedNodes(query.state.data, (node) => {
      if (
        !branchName &&
        node.id === branchId &&
        typeof node.name === 'string'
      ) {
        branchName = node.name;
      }
    });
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
  walkCachedNodes(value, (node) => {
    if (typeof node.branchId === 'string') {
      branchIds.add(node.branchId);
    }
  });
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
      status: resolveStockStatus(branchStock.quantity, lowStockThreshold),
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
    status: resolveStockStatus(totalQuantity, lowStockThreshold),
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

  return detailQueryKey
    ? (queryClient.getQueryData<StockItemResponse>(detailQueryKey) ?? null)
    : null;
}

function getCachedStockListItem(
  queryClient: QueryClient,
  stockItemId: string
): StockItemListItem | null {
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isConvexQueryKeyForFunctionName(entry.queryKey, STOCK_LIST_QUERY_NAME)
  })) {
    const stockItem = queryClient
      .getQueryData<StockItemListResponse>(query.queryKey)
      ?.data.find((item) => item.id === stockItemId);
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

function resolveLowStockThreshold(
  item: Pick<StockItemListItem, 'lowStockThreshold'>,
  body: UpdateStockItemRequest
): number {
  return body.lowStockThreshold === undefined
    ? getLowStockThreshold(item)
    : body.lowStockThreshold;
}

function applySharedStockItemFieldUpdates<
  T extends Pick<
    StockItemListItem,
    | 'name'
    | 'description'
    | 'imageStorageId'
    | 'imageUrl'
    | 'assetValue'
    | 'lowStockThreshold'
  > & { quantity: number }
>(item: T, body: UpdateStockItemRequest, lowStockThreshold: number): T {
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
    status: resolveStockStatus(item.quantity, lowStockThreshold),
    updatedAt: new Date().toISOString()
  };
}

function applyStockItemUpdateToDetail(
  stockItem: StockItemResponse,
  body: UpdateStockItemRequest
): StockItemResponse {
  const lowStockThreshold = resolveLowStockThreshold(stockItem, body);
  const updatedAt = new Date().toISOString();

  return {
    ...applySharedStockItemFieldUpdates(stockItem, body, lowStockThreshold),
    unit:
      body.unit === undefined
        ? stockItem.unit
        : normalizeOptionalText(body.unit),
    isActive: body.isActive === undefined ? stockItem.isActive : body.isActive,
    branchStocks: stockItem.branchStocks.map((branchStock) => ({
      ...branchStock,
      status: resolveStockStatus(branchStock.quantity, lowStockThreshold),
      updatedAt
    }))
  };
}

function applyStockItemUpdateToListItem(
  item: StockItemListItem,
  body: UpdateStockItemRequest
): StockItemListItem {
  return applySharedStockItemFieldUpdates(
    item,
    body,
    resolveLowStockThreshold(item, body)
  );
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

  return finalizeFilteredListItem(
    previous,
    stockItemId,
    applyStockItemUpdateToListItem(previous.data[existingIndex], body),
    args
  );
}

function updateStockItemFieldsInCache(
  queryClient: QueryClient,
  stockItemId: string,
  body: UpdateStockItemRequest,
  rollbacks: OptimisticCacheRollback[]
): StockItemResponse | null {
  let optimisticStockItem: StockItemResponse | null = null;
  patchStockDetail(
    queryClient,
    stockItemId,
    (previous) => {
      optimisticStockItem = applyStockItemUpdateToDetail(previous, body);

      return optimisticStockItem;
    },
    rollbacks
  );
  if (body.lowStockThreshold !== undefined) {
    patchBranchStocksData(
      queryClient,
      stockItemId,
      (previous) => ({
        data: previous.data.map((branchStock) => ({
          ...branchStock,
          status: resolveStockStatus(
            branchStock.quantity,
            body.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD
          )
        }))
      }),
      rollbacks
    );
  }
  updateStockLists(
    queryClient,
    (previous, args) =>
      updateStockItemInList(previous, stockItemId, body, args),
    rollbacks
  );

  return optimisticStockItem;
}

function getExistingBranchStock(
  queryClient: QueryClient,
  stockItemId: string,
  branchId: string
): BranchStock | null {
  const fromDetail = getCachedStockDetail(
    queryClient,
    stockItemId
  )?.branchStocks.find((branchStock) => branchStock.branchId === branchId);
  if (fromDetail) return fromDetail;
  const branchStocksQueryKey = getBranchStocksQueryKey(stockItemId);

  return branchStocksQueryKey
    ? (queryClient
        .getQueryData<{ data: BranchStock[] }>(branchStocksQueryKey)
        ?.data.find((branchStock) => branchStock.branchId === branchId) ?? null)
    : null;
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
    status: resolveStockStatus(quantity, lowStockThreshold),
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
    status: resolveStockStatus(totalQuantity, lowStockThreshold),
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
    status: resolveStockStatus(quantity, lowStockThreshold),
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

  return finalizeFilteredListItem(
    previous,
    stockItemId,
    updateListItemQuantity(
      previous.data[existingIndex],
      args,
      branchId,
      previousBranchQuantity,
      nextBranchQuantity
    ),
    args
  );
}

const OVERVIEW_STATUS_COUNT_KEYS: Record<
  StockStatus,
  'available' | 'lowStock' | 'outOfStock'
> = {
  in_stock: 'available',
  low_stock: 'lowStock',
  out_of_stock: 'outOfStock'
};

function sortCriticalItems(
  criticalItems: DashboardStockOverview['criticalItems']
) {
  return [...criticalItems].sort((left, right) =>
    left.status !== right.status
      ? left.status === 'out_of_stock'
        ? -1
        : 1
      : left.quantity !== right.quantity
        ? left.quantity - right.quantity
        : left.stockItemName.localeCompare(right.stockItemName)
  );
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
  const nextStatus = resolveStockStatus(nextBranchQuantity, threshold);
  const nextStatusKey = OVERVIEW_STATUS_COUNT_KEYS[nextStatus];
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
  const previousStatusKey = OVERVIEW_STATUS_COUNT_KEYS[previousStatus];
  const counts = { ...previous.counts };
  if (previousStatusKey !== nextStatusKey) {
    counts[previousStatusKey] = Math.max(0, counts[previousStatusKey] - 1);
    counts[nextStatusKey] += 1;
  }

  const criticalItems = [...previous.criticalItems];
  if (nextStatus === 'in_stock') {
    if (existingIndex !== -1) {
      criticalItems.splice(existingIndex, 1);
    }
  } else if (existingIndex === -1 && stockItem) {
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
  } else if (existingIndex !== -1) {
    criticalItems[existingIndex] = {
      ...criticalItems[existingIndex],
      stockItemName:
        stockItem?.name ?? criticalItems[existingIndex].stockItemName,
      quantity: nextBranchQuantity,
      assetValue:
        stockItem?.assetValue ?? criticalItems[existingIndex].assetValue,
      status: nextStatus
    };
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
  patchStockDetail(
    queryClient,
    stockItemId,
    (previous) => updateDetailQuantity(previous, branchStock),
    rollbacks
  );
  patchBranchStocksData(
    queryClient,
    stockItemId,
    (previous) => ({ data: upsertBranchStock(previous.data, branchStock) }),
    rollbacks
  );
  updateStockLists(
    queryClient,
    (previous, args) =>
      updateStockQuantityInList(
        queryClient,
        previous,
        stockItem,
        stockItemId,
        branchId,
        previousBranchQuantity,
        nextBranchQuantity,
        args
      ),
    rollbacks
  );
  updateDashboardOverviews(
    queryClient,
    (previous, args) =>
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

export function applyOptimisticStockItemCreate(
  queryClient: QueryClient,
  body: CreateStockItemRequest
): OptimisticStockItemSnapshot {
  const optimisticStockItem = buildOptimisticStockItem(queryClient, body);
  const rollbacks: OptimisticCacheRollback[] = [];

  syncStockItemToCacheWithRollbacks(
    queryClient,
    optimisticStockItem,
    rollbacks
  );

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticStockItem
  });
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
  const optimisticStockItemId = snapshot.optimisticStockItem.id;
  updateStockLists(queryClient, (previous, args) =>
    upsertStockItemInList(
      removeStockItemFromList(previous, optimisticStockItemId),
      data,
      args
    )
  );
  syncStockItemToCacheWithRollbacks(queryClient, data);
}

export function applyOptimisticStockItemUpdate(
  queryClient: QueryClient,
  stockItemId: string,
  body: UpdateStockItemRequest
): OptimisticStockItemSnapshot {
  if (!getCachedStockItem(queryClient, stockItemId)) {
    return { optimisticStockItem: null, rollback: () => undefined };
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  const optimisticStockItem = updateStockItemFieldsInCache(
    queryClient,
    stockItemId,
    body,
    rollbacks
  );

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticStockItem
  });
}

export function replaceOptimisticStockItemUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticStockItemSnapshot,
  data: UpdateStockItemResponse
): void {
  syncStockItemToCacheWithRollbacks(queryClient, data);
}

export function applyOptimisticBranchStockAdd(
  queryClient: QueryClient,
  stockItemId: string,
  body: AddBranchStockRequest
): OptimisticStockQuantitySnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  applyBranchQuantityChange(
    queryClient,
    stockItemId,
    body.branchId,
    (getCachedBranchQuantity(queryClient, stockItemId, body.branchId) ?? 0) +
      body.quantity,
    rollbacks
  );

  return quantitySnapshot(queryClient, rollbacks);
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

  return quantitySnapshot(queryClient, rollbacks);
}

function computeBulkRestockExpenseAmount(
  queryClient: QueryClient,
  body: BulkRestockOptimisticRequest,
  targetBranchIds: string[]
): number {
  const branchCount = targetBranchIds.length;
  let totalAmount = 0;

  for (const item of body.items) {
    if (item.quantity <= 0) {
      continue;
    }

    const stockItem = getCachedStockItem(queryClient, item.stockItemId);
    const assetValue = parseMoneyAmount(stockItem?.assetValue ?? 0);
    totalAmount += assetValue * item.quantity * branchCount;
  }

  return totalAmount;
}

export function applyOptimisticBulkRestock(
  queryClient: QueryClient,
  body: BulkRestockOptimisticRequest
): OptimisticStockQuantitySnapshot {
  const targetBranchIds = getBulkRestockTargetBranchIds(queryClient, body);
  if (targetBranchIds.length === 0) {
    return { rollback: () => undefined };
  }
  const rollbacks: OptimisticCacheRollback[] = [];
  for (const item of body.items) {
    if (item.quantity <= 0) {
      continue;
    }
    for (const branchId of targetBranchIds) {
      applyBranchQuantityChange(
        queryClient,
        item.stockItemId,
        branchId,
        (getCachedBranchQuantity(queryClient, item.stockItemId, branchId) ??
          0) + item.quantity,
        rollbacks
      );
    }
  }

  const baseSnapshot = quantitySnapshot(queryClient, rollbacks);
  if (body.recordExpense !== true) {
    return baseSnapshot;
  }

  const expenseAmount = computeBulkRestockExpenseAmount(
    queryClient,
    body,
    targetBranchIds
  );
  const statSnapshot = applyStatImpacts(
    queryClient,
    buildExpenseImpacts({
      amount: expenseAmount,
      expenseAtMs: Date.now()
    })
  );

  return {
    rollback: statSnapshot
      ? mergeStatSnapshotIntoRollback(baseSnapshot.rollback, statSnapshot)
      : baseSnapshot.rollback
  };
}

function upsertBranchStockByBranch(
  data: BranchStockResponse[],
  branchStock: BranchStockResponse
) {
  const existingIndex = data.findIndex(
    (entry) =>
      entry.id === branchStock.id || entry.branchId === branchStock.branchId
  );
  const nextData =
    existingIndex === -1
      ? [...data, branchStock]
      : data.map((entry, index) =>
          index === existingIndex ? branchStock : entry
        );

  return [...nextData].sort((left, right) =>
    left.branchName.localeCompare(right.branchName)
  );
}

export function syncStockItemToCache(
  queryClient: QueryClient,
  stockItem: StockItemResponse
) {
  queryClient.setQueryData(
    stockQueries.detail(stockItem.id).queryKey,
    stockItem
  );
  syncEntityInConvexListQueries<StockItemListItem>(
    queryClient,
    STOCK_LIST_QUERY_NAME,
    stockItem
  );
  queryClient.setQueryData<BranchStockListResponse>(
    stockQueries.branchStocks(stockItem.id).queryKey,
    { data: stockItem.branchStocks }
  );
}

export function syncBranchStockToCache(
  queryClient: QueryClient,
  stockItemId: string,
  branchStock: BranchStockResponse
) {
  queryClient.setQueryData<StockItemResponse>(
    stockQueries.detail(stockItemId).queryKey,
    (previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        branchStocks: upsertBranchStockByBranch(
          previous.branchStocks,
          branchStock
        )
      };
    }
  );

  queryClient.setQueryData<BranchStockListResponse>(
    stockQueries.branchStocks(stockItemId).queryKey,
    (previous: BranchStockListResponse | undefined) => {
      if (!previous) {
        return previous;
      }

      return { data: upsertBranchStockByBranch(previous.data, branchStock) };
    }
  );
}
