import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type StockItemListResponse = FunctionReturnType<
  typeof api.stockItems.listPageForActiveClinic
>;
export type StockItemListItem = StockItemListResponse['data'][number];
export type StockStatus = StockItemListItem['status'];

export type StockItemResponse = FunctionReturnType<
  typeof api.stockItems.getForActiveClinic
>;

export type BranchStockListResponse = FunctionReturnType<
  typeof api.stockItems.getBranchStocksForActiveClinic
>;
export type BranchStockResponse = BranchStockListResponse['data'][number];

export type CategoriesResponse = FunctionReturnType<
  typeof api.stockItems.listCategoriesForActiveClinic
>;
export type VendorsResponse = FunctionReturnType<
  typeof api.stockItems.listVendorsForActiveClinic
>;

export type GenerateStockUploadUrlResponse = FunctionReturnType<
  typeof api.stockItems.generateUploadUrlForActiveClinic
>;

export type CreateStockItemRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.stockItems.createForActiveClinic>
>;
export type CreateStockItemResponse = FunctionReturnType<
  typeof api.stockItems.createForActiveClinic
>;

export type UpdateStockItemRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.stockItems.updateForActiveClinic>>,
  'stockItemId'
>;
export type UpdateStockItemResponse = FunctionReturnType<
  typeof api.stockItems.updateForActiveClinic
>;

export type DeleteStockItemResponse = FunctionReturnType<
  typeof api.stockItems.removeForActiveClinic
>;

export type AddBranchStockRequest = Omit<
  UnbrandConvexIds<
    FunctionArgs<typeof api.stockItems.addBranchStockForActiveClinic>
  >,
  'stockItemId'
>;
export type AddBranchStockResponse = FunctionReturnType<
  typeof api.stockItems.addBranchStockForActiveClinic
>;

export type UpdateBranchStockRequest = Omit<
  UnbrandConvexIds<
    FunctionArgs<typeof api.stockItems.updateBranchStockForActiveClinic>
  >,
  'stockItemId' | 'branchId'
>;
export type UpdateBranchStockResponse = FunctionReturnType<
  typeof api.stockItems.updateBranchStockForActiveClinic
>;

export type BulkRestockItem = UnbrandConvexIds<
  FunctionArgs<typeof api.stockItems.bulkRestockForActiveClinic>
>['items'][number];
export type BulkRestockRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.stockItems.bulkRestockForActiveClinic>
>;
export type BulkRestockResponse = FunctionReturnType<
  typeof api.stockItems.bulkRestockForActiveClinic
>;

export type GetStockItemsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.stockItems.listPageForActiveClinic>
>;
export type StockSortBy = NonNullable<GetStockItemsQueryParams['sortBy']>;

export interface StockQueryOptions {
  enabled?: boolean;
}
