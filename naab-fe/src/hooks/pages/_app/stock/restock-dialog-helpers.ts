import type { BulkRestockItem } from '@/lib/convex/data/stock';

export interface RestockItem extends BulkRestockItem {
  name: string;
  assetValue: number;
}

export interface MinimalStockItem {
  id: string;
  name: string;
  assetValue: number;
}

export const RESTOCK_TABLE_ROW_HEIGHT = 58;
export const RESTOCK_TABLE_MAX_VISIBLE_ROWS = 3;

export function createRestockItemFromMinimal(
  item: MinimalStockItem
): RestockItem {
  return {
    stockItemId: item.id,
    name: item.name,
    quantity: 1,
    assetValue: item.assetValue
  };
}

export function createRestockItemsMap(
  items: RestockItem[] = []
): Map<string, RestockItem> {
  return new Map(items.map((item) => [item.stockItemId, item]));
}

export function addRestockItemToMap(
  items: Map<string, RestockItem>,
  stockItem: {
    id: string;
    name: string;
    assetValue: number | string | null | undefined;
  }
): Map<string, RestockItem> {
  if (items.has(stockItem.id)) {
    return items;
  }

  const nextItems = new Map(items);
  nextItems.set(stockItem.id, {
    stockItemId: stockItem.id,
    name: stockItem.name,
    quantity: 1,
    assetValue: Number(stockItem.assetValue) || 0
  });

  return nextItems;
}

export function removeRestockItemFromMap(
  items: Map<string, RestockItem>,
  stockItemId: string
): Map<string, RestockItem> {
  const nextItems = new Map(items);
  nextItems.delete(stockItemId);

  return nextItems;
}

export function updateRestockItemQuantityInMap(
  items: Map<string, RestockItem>,
  stockItemId: string,
  quantity: number
): Map<string, RestockItem> {
  const nextItems = new Map(items);
  const item = nextItems.get(stockItemId);
  if (!item) {
    return nextItems;
  }

  if (quantity <= 0) {
    nextItems.delete(stockItemId);

    return nextItems;
  }

  nextItems.set(stockItemId, { ...item, quantity });

  return nextItems;
}

export function computeRestockTableContentMinHeight(options: {
  catalogTotal: number | undefined;
  selectedItemCount: number;
}) {
  const stockItemsCount = Math.max(
    options.catalogTotal ?? 0,
    options.selectedItemCount
  );
  const visibleRowCount = Math.min(
    stockItemsCount,
    RESTOCK_TABLE_MAX_VISIBLE_ROWS
  );

  return visibleRowCount * RESTOCK_TABLE_ROW_HEIGHT;
}

export function computeRestockTotalExpenseAmount(options: {
  items: Map<string, RestockItem>;
  branchMultiplier: number;
}) {
  return Array.from(options.items.values()).reduce(
    (total, item) =>
      total + item.assetValue * item.quantity * options.branchMultiplier,
    0
  );
}
