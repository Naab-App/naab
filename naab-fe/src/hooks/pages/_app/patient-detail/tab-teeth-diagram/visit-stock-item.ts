export interface VisitStockItem {
  id: string;
  stockItemId: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  maxQuantity?: number;
}
