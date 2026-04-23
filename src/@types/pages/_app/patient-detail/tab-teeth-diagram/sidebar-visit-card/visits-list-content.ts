import type { StockItemListItem } from '@/lib/convex/api';

export interface StableVisitCardActions {
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice: () => Promise<void>;
  onSelectStockItem: (item: StockItemListItem, quantity: number) => void;
  onRemoveStockItem: (itemId: string) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  onAddVisit: () => void;
}
