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

export interface WarmupPrefetchResult {
  cached: number;
  fetched: number;
  failed: number;
}

export async function prefetchWarmupQuerySpecs(
  specs: readonly WarmupQuerySpec[],
  queryClient: QueryClient = defaultQueryClient
): Promise<WarmupPrefetchResult> {
  if (specs.length === 0) {
    return { cached: 0, fetched: 0, failed: 0 };
  }

  const results = await Promise.all(
    specs.map(async (options): Promise<'cached' | 'fetched' | 'failed'> => {
      const hasCacheBefore =
        queryClient.getQueryData(options.queryKey) !== undefined;

      if (hasCacheBefore) {
        return 'cached';
      }

      try {
        await queryClient.fetchQuery({
          ...options,
          staleTime: Infinity
        } as Parameters<typeof queryClient.fetchQuery>[0]);

        return 'fetched';
      } catch {
        return 'failed';
      }
    })
  );

  return {
    cached: results.filter((result) => result === 'cached').length,
    fetched: results.filter((result) => result === 'fetched').length,
    failed: results.filter((result) => result === 'failed').length
  };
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
