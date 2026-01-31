import type { GetStockItemsQueryParams } from './types';

export const stockKeys = {
  // Root key
  all: ['stock'] as const,

  // List queries
  lists: () => [...stockKeys.all, 'list'] as const,
  list: (params?: GetStockItemsQueryParams) =>
    [...stockKeys.lists(), params] as const,

  // Detail queries
  details: () => [...stockKeys.all, 'detail'] as const,
  detail: (stockItemId: string) =>
    [...stockKeys.details(), stockItemId] as const,

  // Branch stock queries
  branchStocks: () => [...stockKeys.all, 'branchStock'] as const,
  branchStockList: (stockItemId: string) =>
    [...stockKeys.branchStocks(), stockItemId] as const,

  // Autocomplete queries
  categories: () => [...stockKeys.all, 'categories'] as const,
  vendors: () => [...stockKeys.all, 'vendors'] as const,

  // Mutation keys
  create: ['stock', 'create'] as const,
  update: ['stock', 'update'] as const,
  delete: ['stock', 'delete'] as const,
  addBranchStock: ['stock', 'branchStock', 'add'] as const,
  updateBranchStock: ['stock', 'branchStock', 'update'] as const,
  bulkRestock: ['stock', 'bulkRestock'] as const
};
