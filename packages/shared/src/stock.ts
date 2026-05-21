export const STOCK_STATUSES = ['in_stock', 'low_stock', 'out_of_stock'] as const;

export type StockStatus = (typeof STOCK_STATUSES)[number];

export function resolveStockStatus(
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
