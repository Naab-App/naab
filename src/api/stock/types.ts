import type { UseQueryOptions } from '@tanstack/react-query';
import type { PaginatedResponse } from '../common/api-helpers';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type StockSortBy =
  | 'name'
  | 'category'
  | 'sku'
  | 'vendor'
  | 'quantity'
  | 'assetValue'
  | 'createdAt'
  | 'updatedAt';

export interface GetStockItemsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string;
  branchId?: string;
  status?: StockStatus;
  excludeOutOfStock?: string;
  sortBy?: StockSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface StockItemListItem {
  id: string;
  organizationId: string;
  name: string;
  sku: string | null;
  category: string | null;
  vendor: string | null;
  quantity: number;
  totalQuantity: number;
  lowStockThreshold: number;
  status: StockStatus;
  assetValue: string;
  imageStorageId: string | null;
  imageUrl: string | null;
  description: string | null;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface BranchStockResponse {
  id: string;
  stockItemId: string;
  branchId: string;
  branchName: string;
  quantity: number;
  status: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StockItemResponse extends StockItemListItem {
  unit: string | null;
  isActive: boolean;
  branchStocks: BranchStockResponse[];
}

export type StockItemListResponse = PaginatedResponse<StockItemListItem>;

export interface BranchStockListResponse {
  data: BranchStockResponse[];
}

export interface CreateStockItemRequest {
  name: string;
  sku?: string | null;
  unit?: string | null;
  category?: string | null;
  vendor?: string | null;
  description?: string | null;
  imageStorageId?: string | null;
  imageUrl?: string | null;
  tags?: string[] | null;
  isActive?: boolean;
  lowStockThreshold?: number;
  assetValue?: number;
  branchStocks?: Array<{
    branchId: string;
    quantity: number;
  }>;
}

export type CreateStockItemResponse = StockItemResponse;

export interface UpdateStockItemRequest {
  name?: string;
  sku?: string | null;
  unit?: string | null;
  category?: string | null;
  vendor?: string | null;
  description?: string | null;
  imageStorageId?: string | null;
  imageUrl?: string | null;
  tags?: string[] | null;
  isActive?: boolean;
  lowStockThreshold?: number;
  assetValue?: number;
}

export type UpdateStockItemResponse = StockItemResponse;

export interface AddBranchStockRequest {
  branchId: string;
  quantity: number;
}

export type AddBranchStockResponse = BranchStockResponse;

export interface UpdateBranchStockRequest {
  quantity: number;
}

export type UpdateBranchStockResponse = BranchStockResponse;

export type CategoriesResponse = string[];
export type VendorsResponse = string[];

export type StockQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export interface BulkRestockItem {
  stockItemId: string;
  quantity: number;
}

export interface BulkRestockRequest {
  branchId: string;
  items: BulkRestockItem[];
  notes?: string;
  recordExpense?: boolean;
}

export interface BulkRestockResponse {
  success: boolean;
  updatedCount: number;
  branchId: string;
  expenseId?: string;
}
