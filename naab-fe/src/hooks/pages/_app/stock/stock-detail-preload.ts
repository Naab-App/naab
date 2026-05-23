import { useCallback, useRef } from 'react';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { prefetchConvexQuery } from '@/hooks/pages/_app/stock/stock-query-prefetch';

export function useStockDetailPreload() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const warmedStockItemIdsRef = useRef<Set<string>>(new Set());

  return useCallback(
    (stockItemId: string) => {
      if (!stockItemId || warmedStockItemIdsRef.current.has(stockItemId)) {
        return;
      }

      warmedStockItemIdsRef.current.add(stockItemId);

      void router
        .preloadRoute({
          to: '/stock/$stockId/edit',
          params: { stockId: stockItemId }
        })
        .catch(() => {
          warmedStockItemIdsRef.current.delete(stockItemId);
        });

      prefetchConvexQuery(queryClient, stockQueries.detail(stockItemId));
      prefetchConvexQuery(queryClient, stockQueries.branchStocks(stockItemId));
      prefetchConvexQuery(queryClient, branchQueries.list());
    },
    [queryClient, router]
  );
}
