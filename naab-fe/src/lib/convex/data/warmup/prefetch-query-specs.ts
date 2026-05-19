import { queryClient as defaultQueryClient } from '@/lib/convex/client';
import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Matches `convexQuery` / `convexQueryOptions` output. Convex resolves the fetch
 * from `queryKey` via `ConvexQueryClient` — there is no top-level `queryFn`.
 */
export interface WarmupQuerySpec {
  queryKey: QueryKey;
  staleTime?: number;
}

export async function prefetchWarmupQuerySpecs(
  specs: readonly WarmupQuerySpec[],
  queryClient: QueryClient = defaultQueryClient
): Promise<number> {
  if (specs.length === 0) {
    return 0;
  }

  const results = await Promise.all(
    specs.map(async (options) => {
      if (queryClient.getQueryData(options.queryKey) !== undefined) {
        return true;
      }

      try {
        await queryClient.fetchQuery({
          ...options,
          staleTime: Infinity
        } as Parameters<typeof queryClient.fetchQuery>[0]);

        return true;
      } catch {
        return false;
      }
    })
  );

  return results.filter(Boolean).length;
}

export function areWarmupQuerySpecsCached(
  specs: readonly WarmupQuerySpec[],
  queryClient: QueryClient = defaultQueryClient
): boolean {
  return (
    specs.length > 0 &&
    specs.every(
      (options) => queryClient.getQueryData(options.queryKey) !== undefined
    )
  );
}
