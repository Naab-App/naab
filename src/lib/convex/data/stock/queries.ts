import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const stockListPageQuery = convexApi.stockItems.listPageForActiveClinic;

export const queries = {
  list: makeConvexQuery(convexApi.stockItems.listPageForActiveClinic),

  detail: makeConvexQuery<
    typeof convexApi.stockItems.getForActiveClinic,
    string
  >(convexApi.stockItems.getForActiveClinic, {
    mapArgs: (stockItemId) => ({ stockItemId: stockItemId ?? '' })
  }),

  branchStocks: makeConvexQuery<
    typeof convexApi.stockItems.getBranchStocksForActiveClinic,
    string
  >(convexApi.stockItems.getBranchStocksForActiveClinic, {
    mapArgs: (stockItemId) => ({ stockItemId: stockItemId ?? '' })
  }),

  categories: makeConvexQuery(
    convexApi.stockItems.listCategoriesForActiveClinic
  ),

  vendors: makeConvexQuery(convexApi.stockItems.listVendorsForActiveClinic)
};

export const toStockItemListRequestArgs = queries.list.args;
export const toStockItemRequestArgs = queries.detail.args;
export const toBranchStockListRequestArgs = queries.branchStocks.args;
export const toStockCategoriesRequestArgs = queries.categories.args;
export const toStockVendorsRequestArgs = queries.vendors.args;
