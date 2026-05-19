import { queryClient } from '@/lib/convex/client';
import type { convexQueryClient } from '@/lib/convex/client';
import { WARMUP_QUERY_REF_REGISTRY } from '@/lib/convex/data/warmup/query-ref-registry';
import {
  convexQueryOptions,
  normalizeConvexQueryArgs
} from '@/lib/convex/query-options';
import type { FunctionArgs, FunctionReference } from 'convex/server';

export interface WarmupCacheEntry {
  ref: string;
  args: unknown;
  data: unknown;
}

function normalizeWarmupEntryArgs(args: unknown): Record<string, unknown> {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    return {};
  }

  return normalizeConvexQueryArgs(args as Record<string, unknown>);
}

/**
 * Seeds TanStack cache from bundled warmup payloads using the same query keys
 * as `convexQuery` / `useQuery(convexQueryOptions(...))`.
 */
export function hydrateWarmupCacheEntries(entries: WarmupCacheEntry[]): number {
  let hydratedCount = 0;

  for (const entry of entries) {
    const query = WARMUP_QUERY_REF_REGISTRY[entry.ref];
    if (!query) {
      continue;
    }

    const normalizedArgs = normalizeWarmupEntryArgs(entry.args);
    const options = convexQueryOptions(
      query,
      normalizedArgs as FunctionArgs<FunctionReference<'query'>>
    );

    queryClient.setQueryData(options.queryKey, entry.data);
    hydratedCount += 1;
  }

  return hydratedCount;
}

/**
 * Convex watch updates must not clear seeded warmup data before the first
 * websocket payload (`localQueryResult` is briefly undefined after subscribe).
 */
export function installWarmupCacheGuard(
  convexClient: NonNullable<typeof convexQueryClient>
): void {
  convexClient.onUpdateQueryKeyHash = (queryHash: string) => {
    const subscription = convexClient.subscriptions[queryHash];
    if (!subscription) {
      return;
    }

    const query = queryClient.getQueryCache().get(queryHash);
    if (!query) {
      return;
    }

    const { queryKey, watch } = subscription;
    let result: { ok: true; value: unknown } | { ok: false; error: unknown };

    try {
      result = { ok: true, value: watch.localQueryResult() };
    } catch (error) {
      result = { ok: false, error };
    }

    if (!result.ok) {
      return;
    }

    const value = result.value;
    queryClient.setQueryData(queryKey, (prev) => {
      if (value !== undefined) {
        return value;
      }

      return prev;
    });
  };
}
