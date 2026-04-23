import { api as convexApi } from '@/lib/convex/api';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BranchStockListResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CategoriesResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  StockItemListResponse,
  StockItemResponse,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse,
  VendorsResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export function stripPreviewFields<T extends { imageUrl?: string | null }>(
  body: T
): Omit<T, 'imageUrl'> {
  const { imageUrl: _imageUrl, ...payload } = body;

  return payload;
}

export async function getStockItemsFn(
  params?: GetStockItemsQueryParams
): Promise<StockItemListResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listPageForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.listPageForActiveClinic>
    >(params ?? {})
  );
}

export async function getStockItemFn(
  stockItemId: string
): Promise<StockItemResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.getForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.getForActiveClinic>
    >({ stockItemId })
  );
}

export async function getBranchStocksFn(
  stockItemId: string
): Promise<BranchStockListResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.getBranchStocksForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.getBranchStocksForActiveClinic>
    >({ stockItemId })
  );
}

export async function getStockCategoriesFn(): Promise<CategoriesResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listCategoriesForActiveClinic,
    {}
  );
}

export async function getStockVendorsFn(): Promise<VendorsResponse> {
  return await requireConvexClient().query(
    convexApi.stockItems.listVendorsForActiveClinic,
    {}
  );
}

export async function generateStockUploadUrlFn(): Promise<{
  uploadUrl: string;
}> {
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
    >(stripPreviewFields(body))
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
      ...stripPreviewFields(body)
    })
  );
}

export async function deleteStockItemFn(stockItemId: string) {
  return await requireConvexClient().mutation(
    convexApi.stockItems.removeForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.removeForActiveClinic>
    >({ stockItemId })
  );
}

export async function addBranchStockFn(
  stockItemId: string,
  body: AddBranchStockRequest
): Promise<AddBranchStockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.addBranchStockForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.addBranchStockForActiveClinic>
    >({
      stockItemId,
      branchId: body.branchId,
      quantity: body.quantity
    })
  );
}

export async function updateBranchStockFn(
  stockItemId: string,
  branchId: string,
  body: UpdateBranchStockRequest
): Promise<UpdateBranchStockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.updateBranchStockForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.updateBranchStockForActiveClinic>
    >({
      stockItemId,
      branchId,
      quantity: body.quantity
    })
  );
}

export async function bulkRestockFn(
  body: BulkRestockRequest
): Promise<BulkRestockResponse> {
  return await requireConvexClient().mutation(
    convexApi.stockItems.bulkRestockForActiveClinic,
    castConvexArgs<
      FunctionArgs<typeof convexApi.stockItems.bulkRestockForActiveClinic>
    >(body)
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
