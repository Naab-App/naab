import { api } from '@/lib/convex/api';
import {
  queryClient,
  readStoredConvexAuthTokens,
  requireConvexClient
} from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { normalizeAppWarmupPath } from '@/lib/convex/data/warmup/app-warmup-paths';
import { normalizeAuthWarmupPath } from '@/lib/convex/data/warmup/auth-warmup-paths';
import {
  type WarmupCacheEntry,
  hydrateWarmupCacheEntries
} from '@/lib/convex/data/warmup/hydrate-cache';
import type { WarmupPrefetchResult } from '@/lib/convex/data/warmup/prefetch-query-specs';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

export interface WarmupClientHintsInput {
  stockBranchScope?: string;
  timezoneOffsetMinutes?: number;
}

export interface ServerWarmupResult extends WarmupPrefetchResult {
  entryCount: number;
  skippedPaths: string[];
  transport: 'query' | 'action' | 'none';
}

function getActiveClinicIdFromCache(): string | null {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );

  return activeClinic?.id ?? null;
}

export function buildWarmupClientHints(
  hints: WarmupClientHintsInput = {}
): WarmupClientHintsInput {
  const clinicId = getActiveClinicIdFromCache();
  const stockBranchScope =
    hints.stockBranchScope ??
    (clinicId
      ? (useStockBranchScopeStore.getState().scopesByClinicId[clinicId] ??
        ALL_BRANCH_STOCK_SCOPE_VALUE)
      : ALL_BRANCH_STOCK_SCOPE_VALUE);

  return {
    stockBranchScope,
    timezoneOffsetMinutes:
      hints.timezoneOffsetMinutes ?? new Date().getTimezoneOffset()
  };
}

async function fetchWarmupEntriesFromServer(
  paths: string[],
  clientHints: WarmupClientHintsInput
): Promise<{
  entries: WarmupCacheEntry[];
  skippedPaths: string[];
  transport: ServerWarmupResult['transport'];
}> {
  if (!readStoredConvexAuthTokens()) {
    return { entries: [], skippedPaths: paths, transport: 'none' };
  }

  const convex = requireConvexClient();
  const args = { paths, clientHints };

  try {
    const result = await convex.query(api.warmup.forAppPaths, args);

    return {
      entries: result.entries,
      skippedPaths: result.skippedPaths,
      transport: 'query'
    };
  } catch (queryError) {
    if (import.meta.env.DEV) {
      console.warn(
        '[server-warmup] warmup.forAppPaths query failed; trying action fallback',
        queryError
      );
    }
  }

  try {
    const result = await convex.action(api.warmup.forAppPathsAction, args);

    return {
      entries: result.entries,
      skippedPaths: result.skippedPaths,
      transport: 'action'
    };
  } catch (actionError) {
    if (import.meta.env.DEV) {
      console.warn(
        '[server-warmup] warmup.forAppPathsAction failed; using client fallback',
        actionError
      );
    }

    return { entries: [], skippedPaths: paths, transport: 'none' };
  }
}

async function fetchAuthWarmupEntriesFromServer(paths: string[]): Promise<{
  entries: WarmupCacheEntry[];
  skippedPaths: string[];
  transport: ServerWarmupResult['transport'];
}> {
  if (!readStoredConvexAuthTokens()) {
    return { entries: [], skippedPaths: paths, transport: 'none' };
  }

  const convex = requireConvexClient();
  const args = { paths };

  try {
    const result = await convex.query(api.warmup.forAuthPaths, args);

    return {
      entries: result.entries,
      skippedPaths: result.skippedPaths,
      transport: 'query'
    };
  } catch (queryError) {
    if (import.meta.env.DEV) {
      console.warn(
        '[server-warmup] warmup.forAuthPaths query failed; trying action fallback',
        queryError
      );
    }
  }

  try {
    const result = await convex.action(api.warmup.forAuthPathsAction, args);

    return {
      entries: result.entries,
      skippedPaths: result.skippedPaths,
      transport: 'action'
    };
  } catch (actionError) {
    if (import.meta.env.DEV) {
      console.warn(
        '[server-warmup] warmup.forAuthPathsAction failed; using client fallback',
        actionError
      );
    }

    return { entries: [], skippedPaths: paths, transport: 'none' };
  }
}

/**
 * Runs BE path-grouped warmup (`warmup.forAppPaths`) and hydrates TanStack cache
 * via `WARMUP_QUERY_REF_REGISTRY` — single source of truth with naab-be handlers.
 */
export async function prefetchServerWarmupForPaths(
  pathnames: readonly string[],
  hints: WarmupClientHintsInput = {}
): Promise<ServerWarmupResult> {
  const paths = [
    ...new Set(pathnames.map((pathname) => normalizeAppWarmupPath(pathname)))
  ];
  const clientHints = buildWarmupClientHints(hints);
  const empty: ServerWarmupResult = {
    cached: 0,
    fetched: 0,
    failed: 0,
    entryCount: 0,
    skippedPaths: paths,
    transport: 'none'
  };

  if (paths.length === 0) {
    return empty;
  }

  const { entries, skippedPaths, transport } =
    await fetchWarmupEntriesFromServer(paths, clientHints);

  if (entries.length === 0) {
    return { ...empty, skippedPaths };
  }

  const hydrated = hydrateWarmupCacheEntries(entries);
  const unknownRefs = entries.filter((entry) => !entry.ref).length;
  const failed = Math.max(0, entries.length - hydrated) + unknownRefs;

  return {
    cached: 0,
    fetched: hydrated,
    failed,
    entryCount: entries.length,
    skippedPaths,
    transport
  };
}

/**
 * Runs BE path-grouped auth warmup (`warmup.forAuthPaths`) and hydrates TanStack cache.
 */
export async function prefetchServerAuthWarmupForPaths(
  pathnames: readonly string[]
): Promise<ServerWarmupResult> {
  const paths = [
    ...new Set(pathnames.map((pathname) => normalizeAuthWarmupPath(pathname)))
  ];
  const empty: ServerWarmupResult = {
    cached: 0,
    fetched: 0,
    failed: 0,
    entryCount: 0,
    skippedPaths: paths,
    transport: 'none'
  };

  if (paths.length === 0) {
    return empty;
  }

  const { entries, skippedPaths, transport } =
    await fetchAuthWarmupEntriesFromServer(paths);

  if (entries.length === 0) {
    return { ...empty, skippedPaths };
  }

  const hydrated = hydrateWarmupCacheEntries(entries);
  const unknownRefs = entries.filter((entry) => !entry.ref).length;
  const failed = Math.max(0, entries.length - hydrated) + unknownRefs;

  return {
    cached: 0,
    fetched: hydrated,
    failed,
    entryCount: entries.length,
    skippedPaths,
    transport
  };
}
