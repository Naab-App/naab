import { api as convexApi } from '@/lib/convex/api';
import {
  removeEntityFromConvexListQueries,
  syncEntityInConvexListQueries
} from '@/lib/convex/cache-updates';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import type {
  BranchStockListResponse,
  BranchStockResponse,
  StockItemListItem,
  StockItemResponse
} from '@/lib/convex/data/stock/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const STOCK_LIST_QUERY_NAME = getFunctionName(
  convexApi.stockItems.listPageForActiveClinic
);

export function syncStockItemToCache(
  queryClient: QueryClient,
  stockItem: StockItemResponse
) {
  queryClient.setQueryData(
    stockQueries.detail(stockItem.id).queryKey,
    stockItem
  );
  syncEntityInConvexListQueries<StockItemListItem>(
    queryClient,
    STOCK_LIST_QUERY_NAME,
    stockItem
  );
  queryClient.setQueryData<BranchStockListResponse>(
    stockQueries.branchStocks(stockItem.id).queryKey,
    { data: stockItem.branchStocks }
  );
}

export function removeStockItemFromCache(
  queryClient: QueryClient,
  stockItemId: string
) {
  queryClient.removeQueries({
    queryKey: stockQueries.detail(stockItemId).queryKey,
    exact: true
  });
  queryClient.removeQueries({
    queryKey: stockQueries.branchStocks(stockItemId).queryKey,
    exact: true
  });
  removeEntityFromConvexListQueries<StockItemListItem>(
    queryClient,
    STOCK_LIST_QUERY_NAME,
    stockItemId
  );
}

export function syncBranchStockToCache(
  queryClient: QueryClient,
  stockItemId: string,
  branchStock: BranchStockResponse
) {
  queryClient.setQueryData<BranchStockListResponse>(
    stockQueries.branchStocks(stockItemId).queryKey,
    (previous) => {
      if (!previous) {
        return previous;
      }

      const existingIndex = previous.data.findIndex(
        (entry) => entry.id === branchStock.id
      );
      const data =
        existingIndex === -1
          ? [...previous.data, branchStock]
          : previous.data.map((entry) =>
              entry.id === branchStock.id ? branchStock : entry
            );

      return { data };
    }
  );
}
