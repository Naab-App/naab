import { ConvexQueryClient } from '@convex-dev/react-query';
import { QueryClient, keepPreviousData } from '@tanstack/react-query';
import { ConvexReactClient } from 'convex/react';

const DEFAULT_QUERY_GC_TIME_MS = 5 * 60 * 1000;

const deploymentUrl = import.meta.env.VITE_CONVEX_URL?.trim();

export const convexDeploymentUrl =
  deploymentUrl && deploymentUrl.length > 0 ? deploymentUrl : null;
export const convexClient = convexDeploymentUrl
  ? new ConvexReactClient(convexDeploymentUrl)
  : null;

export function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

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
