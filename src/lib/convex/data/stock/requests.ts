import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toBranchStockListRequestArgs,
  toStockCategoriesRequestArgs,
  toStockItemListRequestArgs,
  toStockItemRequestArgs,
  toStockVendorsRequestArgs
} from '@/lib/convex/data/stock/queries';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BranchStockListResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CategoriesResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  DeleteStockItemResponse,
  GenerateStockUploadUrlResponse,
  GetStockItemsQueryParams,
  StockItemListResponse,
  StockItemResponse,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse,
  VendorsResponse
} from '@/lib/convex/data/stock/types';
import { castConvexArgs } from '@/lib/convex/ids';
import type { FunctionArgs } from 'convex/server';

export async function getStockItemsFn(
  params?: GetStockItemsQueryParams
): Promise<StockItemListResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listPageForActiveClinic,
    toStockItemListRequestArgs(params)
  );
}

export async function getStockItemFn(
  stockItemId: string
): Promise<StockItemResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.getForActiveClinic,
    toStockItemRequestArgs(stockItemId)
  );
}

export async function getBranchStocksFn(
  stockItemId: string
): Promise<BranchStockListResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.getBranchStocksForActiveClinic,
    toBranchStockListRequestArgs(stockItemId)
  );
}

export async function getStockCategoriesFn(): Promise<CategoriesResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listCategoriesForActiveClinic,
    toStockCategoriesRequestArgs()
  );
}

export async function getStockVendorsFn(): Promise<VendorsResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listVendorsForActiveClinic,
    toStockVendorsRequestArgs()
  );
}

export async function generateStockUploadUrlFn(): Promise<GenerateStockUploadUrlResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.generateUploadUrlForActiveClinic,
    {}
  );
}

export async function createStockItemFn(
  body: CreateStockItemRequest
): Promise<CreateStockItemResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.createForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.createForActiveClinic>
    >(body)
  );
}

export async function updateStockItemFn(
  stockItemId: string,
  body: UpdateStockItemRequest
): Promise<UpdateStockItemResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.updateForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.updateForActiveClinic>
    >({
      stockItemId,
      ...body
    })
  );
}

export async function deleteStockItemFn(
  stockItemId: string
): Promise<DeleteStockItemResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.removeForActiveClinic,
    { stockItemId }
  );
}

export async function addBranchStockFn(
  stockItemId: string,
  body: AddBranchStockRequest
): Promise<AddBranchStockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.addBranchStockForActiveClinic,
    {
      stockItemId,
      ...body
    }
  );
}

export async function updateBranchStockFn(
  stockItemId: string,
  branchId: string,
  body: UpdateBranchStockRequest
): Promise<UpdateBranchStockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.updateBranchStockForActiveClinic,
    {
      stockItemId,
      branchId,
      ...body
    }
  );
}

export async function bulkRestockFn(
  body: BulkRestockRequest
): Promise<BulkRestockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.bulkRestockForActiveClinic,
    body
  );
}

export const functions = {
  getStockItems: getStockItemsFn,
  getStockItem: getStockItemFn,
  getBranchStocks: getBranchStocksFn,
  getStockCategories: getStockCategoriesFn,
  getStockVendors: getStockVendorsFn,
  generateStockUploadUrl: generateStockUploadUrlFn,
  createStockItem: createStockItemFn,
  updateStockItem: updateStockItemFn,
  deleteStockItem: deleteStockItemFn,
  addBranchStock: addBranchStockFn,
  updateBranchStock: updateBranchStockFn,
  bulkRestock: bulkRestockFn
};
