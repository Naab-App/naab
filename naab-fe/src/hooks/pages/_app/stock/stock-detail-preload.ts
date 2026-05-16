import { useCallback, useRef } from 'react';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

/** Convex query descriptors are not assignable to prefetchQuery generics; narrow at runtime. */
function prefetchQuery(queryClient: QueryClient, options: unknown) {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}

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

      prefetchQuery(queryClient, stockQueries.detail(stockItemId));
      prefetchQuery(queryClient, stockQueries.branchStocks(stockItemId));
      prefetchQuery(queryClient, branchQueries.list());
    },
    [queryClient, router]
  );
}
