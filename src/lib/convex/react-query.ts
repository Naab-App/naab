import { convexClient } from '@/lib/convex/client';
import { ConvexQueryClient } from '@convex-dev/react-query';
import { QueryClient, keepPreviousData } from '@tanstack/react-query';

/** Inactive query cache time for TanStack Query (app default). */
const DEFAULT_QUERY_GC_TIME_MS = 5 * 60 * 1000;

export const convexQueryClient = convexClient
  ? new ConvexQueryClient(convexClient)
  : null;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: DEFAULT_QUERY_GC_TIME_MS,
      staleTime: Infinity,
      placeholderData: keepPreviousData,
      ...(convexQueryClient
        ? {
            queryKeyHashFn: convexQueryClient.hashFn(),
            queryFn: convexQueryClient.queryFn()
          }
        : {})
    }
  }
});

if (convexQueryClient) {
  convexQueryClient.connect(queryClient);
}
