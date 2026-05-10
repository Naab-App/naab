export interface RestockItem {
  stockItemId: string;
  name: string;
  quantity: number;
  maxQuantity?: number;
}
