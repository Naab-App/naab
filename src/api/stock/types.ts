import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type StockItemListResponse =
  paths['/api/v1/stock']['get']['responses']['200']['content']['application/json'];

export type StockItemResponse =
  paths['/api/v1/stock/{stockItemId}']['get']['responses']['200']['content']['application/json'];

export type StockItemListItem = StockItemListResponse['data'][number];

export type CreateStockItemRequest = NonNullable<
  paths['/api/v1/stock']['post']['requestBody']
>['content']['application/json'];

export type CreateStockItemResponse =
  paths['/api/v1/stock']['post']['responses']['201']['content']['application/json'];

export type UpdateStockItemRequest = NonNullable<
  paths['/api/v1/stock/{stockItemId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdateStockItemResponse =
  paths['/api/v1/stock/{stockItemId}']['patch']['responses']['200']['content']['application/json'];

export type StockSortBy =
  | 'name'
  | 'category'
  | 'sku'
  | 'vendor'
  | 'assetValue'
  | 'createdAt';

export type GetStockItemsQueryParams = Omit<
  NonNullable<paths['/api/v1/stock']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder'
> & {
  search?: string;
  filter?: string;
  sortBy?: StockSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type BranchStockListResponse =
  paths['/api/v1/stock/{stockItemId}/branches']['get']['responses']['200']['content']['application/json'];

export type BranchStockResponse = BranchStockListResponse['data'][number];

export type AddBranchStockRequest = NonNullable<
  paths['/api/v1/stock/{stockItemId}/branches']['post']['requestBody']
>['content']['application/json'];

export type AddBranchStockResponse =
  paths['/api/v1/stock/{stockItemId}/branches']['post']['responses']['201']['content']['application/json'];

export type UpdateBranchStockRequest = NonNullable<
  paths['/api/v1/stock/{stockItemId}/branches/{branchId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdateBranchStockResponse =
  paths['/api/v1/stock/{stockItemId}/branches/{branchId}']['patch']['responses']['200']['content']['application/json'];

export type CategoriesResponse =
  paths['/api/v1/stock/categories']['get']['responses']['200']['content']['application/json'];

export type VendorsResponse =
  paths['/api/v1/stock/vendors']['get']['responses']['200']['content']['application/json'];

export type StockQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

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
