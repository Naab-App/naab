import { convexClient } from '@/lib/convex/client';
import { ConvexQueryClient } from '@convex-dev/react-query';
import { QueryClient } from '@tanstack/react-query';

export const convexQueryClient = convexClient
  ? new ConvexQueryClient(convexClient)
  : null;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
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
