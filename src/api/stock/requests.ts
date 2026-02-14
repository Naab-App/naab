import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from './types';

export async function getStockItemsFn(params?: GetStockItemsQueryParams) {
  const response = await apiClient.GET('/api/v1/stock', {
    params: { query: params }
  });

  return ensureData(response.data, '/api/v1/stock');
}

export async function getStockItemFn(stockItemId: string) {
  const response = await apiClient.GET('/api/v1/stock/{stockItemId}', {
    params: { path: { stockItemId } }
  });

  return ensureData(response.data, `/api/v1/stock/${stockItemId}`);
}

export async function createStockItemFn(body: CreateStockItemRequest) {
  const response = await apiClient.POST('/api/v1/stock', { body });

  return ensureData(response.data, '/api/v1/stock') as CreateStockItemResponse;
}

export async function updateStockItemFn(
  stockItemId: string,
  body: UpdateStockItemRequest
) {
  const response = await apiClient.PATCH('/api/v1/stock/{stockItemId}', {
    params: { path: { stockItemId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/stock/${stockItemId}`
  ) as UpdateStockItemResponse;
}

export async function deleteStockItemFn(stockItemId: string) {
  const response = await apiClient.DELETE('/api/v1/stock/{stockItemId}', {
    params: { path: { stockItemId } }
  });

  return response;
}

export async function getBranchStocksFn(stockItemId: string) {
  const response = await apiClient.GET('/api/v1/stock/{stockItemId}/branches', {
    params: { path: { stockItemId } }
  });

  return ensureData(response.data, `/api/v1/stock/${stockItemId}/branches`);
}

export async function addBranchStockFn(
  stockItemId: string,
  body: AddBranchStockRequest
) {
  const response = await apiClient.POST(
    '/api/v1/stock/{stockItemId}/branches',
    {
      params: { path: { stockItemId } },
      body
    }
  );

  return ensureData(
    response.data,
    `/api/v1/stock/${stockItemId}/branches`
  ) as AddBranchStockResponse;
}

export async function updateBranchStockFn(
  stockItemId: string,
  branchId: string,
  body: UpdateBranchStockRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/stock/{stockItemId}/branches/{branchId}',
    {
      params: { path: { stockItemId, branchId } },
      body
    }
  );

  return ensureData(
    response.data,
    `/api/v1/stock/${stockItemId}/branches/${branchId}`
  ) as UpdateBranchStockResponse;
}

export async function bulkRestockFn(body: BulkRestockRequest) {
  const response = await apiClient.POST('/api/v1/stock/bulk-restock', { body });

  return ensureData(
    response.data,
    '/api/v1/stock/bulk-restock'
  ) as BulkRestockResponse;
}

export async function getStockCategoriesFn() {
  const response = await apiClient.GET('/api/v1/stock/categories');

  return ensureData(response.data, '/api/v1/stock/categories');
}

export async function getStockVendorsFn() {
  const response = await apiClient.GET('/api/v1/stock/vendors');

  return ensureData(response.data, '/api/v1/stock/vendors');
}

export const functions = {
  getStockItems: getStockItemsFn,
  getStockItem: getStockItemFn,
  createStockItem: createStockItemFn,
  updateStockItem: updateStockItemFn,
  deleteStockItem: deleteStockItemFn,
  getBranchStocks: getBranchStocksFn,
  addBranchStock: addBranchStockFn,
  updateBranchStock: updateBranchStockFn,
  bulkRestock: bulkRestockFn,
  getStockCategories: getStockCategoriesFn,
  getStockVendors: getStockVendorsFn
};
