import type { GetStockItemsQueryParams } from '../common/api-types';

export const keys = {
  all: ['stock'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetStockItemsQueryParams) =>
    [...keys.lists(), params] as const,

  infiniteLists: () => [...keys.all, 'infinite'] as const,
  infiniteList: (params?: Omit<GetStockItemsQueryParams, 'page'>) =>
    [...keys.infiniteLists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (stockItemId: string) => [...keys.details(), stockItemId] as const,

  branchStocks: () => [...keys.all, 'branchStock'] as const,
  branchStockList: (stockItemId: string) =>
    [...keys.branchStocks(), stockItemId] as const,

  categories: () => [...keys.all, 'categories'] as const,
  vendors: () => [...keys.all, 'vendors'] as const,

  create: ['stock', 'create'] as const,
  update: ['stock', 'update'] as const,
  delete: ['stock', 'delete'] as const,
  addBranchStock: ['stock', 'branchStock', 'add'] as const,
  updateBranchStock: ['stock', 'branchStock', 'update'] as const,
  bulkRestock: ['stock', 'bulkRestock'] as const
};

export const stockKeys = keys;
