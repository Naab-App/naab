import {
  queryClient,
  readStoredConvexAuthTokens
} from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { buildGlobalAppWarmupQuerySpecs } from '@/lib/convex/data/warmup/app-global-warmup-specs';
import {
  getIdleAppWarmupPaths,
  normalizeAppWarmupPath
} from '@/lib/convex/data/warmup/app-warmup-paths';
import { buildAuthWarmupQuerySpecsForPath } from '@/lib/convex/data/warmup/auth-warmup-specs';
import {
  getIdleAuthWarmupPaths,
  normalizeAuthWarmupPath
} from '@/lib/convex/data/warmup/auth-warmup-paths';
import {
  type WarmupPrefetchResult,
  type WarmupQuerySpec,
  prefetchWarmupQuerySpecs
} from '@/lib/convex/data/warmup/prefetch-query-specs';
import {
  prefetchServerAuthWarmupForPaths,
  prefetchServerWarmupForPaths
} from '@/lib/convex/data/warmup/server-warmup';
import { buildWarmupQuerySpecsForPath } from '@/lib/convex/data/warmup/table-page-warmup-specs';

function getActiveClinicIdFromCache(): string | null {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );

  return activeClinic?.id ?? null;
}

function mergeWarmupPrefetchResults(
  left: WarmupPrefetchResult,
  right: WarmupPrefetchResult
): WarmupPrefetchResult {
  return {
    cached: left.cached + right.cached,
    fetched: left.fetched + right.fetched,
    failed: left.failed + right.failed
  };
}

async function prefetchGlobalAppWarmupQueries(): Promise<WarmupPrefetchResult> {
  const specs = buildGlobalAppWarmupQuerySpecs();

  if (specs.length === 0) {
    return { cached: 0, fetched: 0, failed: 0 };
  }

  return prefetchWarmupQuerySpecs(
    specs as WarmupQuerySpec[],
    queryClient
  );
}

async function prefetchClientWarmupForPaths(
  pathnames: readonly string[],
  activeClinicId: string
): Promise<WarmupPrefetchResult> {
  const aggregate: WarmupPrefetchResult = { cached: 0, fetched: 0, failed: 0 };
  const specs = pathnames.flatMap((pathname) =>
    buildWarmupQuerySpecsForPath(pathname, activeClinicId)
  );

  if (specs.length === 0) {
    return aggregate;
  }

  const prefetchResult = await prefetchWarmupQuerySpecs(specs, queryClient);

  return mergeWarmupPrefetchResults(aggregate, prefetchResult);
}

async function prefetchClientAuthWarmupForPaths(
  pathnames: readonly string[]
): Promise<WarmupPrefetchResult> {
  const aggregate: WarmupPrefetchResult = { cached: 0, fetched: 0, failed: 0 };
  const specs = pathnames.flatMap((pathname) =>
    buildAuthWarmupQuerySpecsForPath(pathname)
  );

  if (specs.length === 0) {
    return aggregate;
  }

  const prefetchResult = await prefetchWarmupQuerySpecs(specs, queryClient);

  return mergeWarmupPrefetchResults(aggregate, prefetchResult);
}

/**
 * Auth route warmup: BE path grouping for setup routes (e.g. /select-clinic).
 */
export async function prefetchAuthWarmupQueries(
  pathnames?: readonly string[]
): Promise<WarmupPrefetchResult> {
  const emptyResult: WarmupPrefetchResult = {
    cached: 0,
    fetched: 0,
    failed: 0
  };

  if (!readStoredConvexAuthTokens()) {
    return emptyResult;
  }

  const normalizedPaths = [
    ...new Set(
      (pathnames?.length ? pathnames : getIdleAuthWarmupPaths()).map(
        (pathname) => normalizeAuthWarmupPath(pathname)
      )
    )
  ];

  const serverResult = await prefetchServerAuthWarmupForPaths(normalizedPaths);

  const pathsNeedingClientFallback =
    serverResult.transport === 'none'
      ? normalizedPaths
      : serverResult.skippedPaths;

  if (pathsNeedingClientFallback.length === 0) {
    return {
      cached: serverResult.cached,
      fetched: serverResult.fetched,
      failed: serverResult.failed
    };
  }

  const clientResult = await prefetchClientAuthWarmupForPaths(
    pathsNeedingClientFallback
  );

  return mergeWarmupPrefetchResults(serverResult, clientResult);
}

/**
 * Idle app warmup: BE path grouping for all table routes (default), or a subset
 * when `pathnames` is passed (e.g. route loader for one page).
 */
export async function prefetchDirectWarmupQueries(
  pathnames?: readonly string[]
): Promise<WarmupPrefetchResult> {
  const authResult = await prefetchAuthWarmupQueries();
  const globalResult = await prefetchGlobalAppWarmupQueries();
  const activeClinicId = getActiveClinicIdFromCache();

  if (!activeClinicId) {
    return mergeWarmupPrefetchResults(authResult, globalResult);
  }

  const normalizedPaths = [
    ...new Set(
      (pathnames?.length ? pathnames : getIdleAppWarmupPaths()).map(
        (pathname) => normalizeAppWarmupPath(pathname)
      )
    )
  ];

  const serverResult = await prefetchServerWarmupForPaths(normalizedPaths);

  const pathsNeedingClientFallback =
    serverResult.transport === 'none'
      ? normalizedPaths
      : serverResult.skippedPaths;

  if (pathsNeedingClientFallback.length === 0) {
    return mergeWarmupPrefetchResults(
      mergeWarmupPrefetchResults(authResult, globalResult),
      {
        cached: serverResult.cached,
        fetched: serverResult.fetched,
        failed: serverResult.failed
      }
    );
  }

  const clientResult = await prefetchClientWarmupForPaths(
    pathsNeedingClientFallback,
    activeClinicId
  );

  return mergeWarmupPrefetchResults(
    mergeWarmupPrefetchResults(
      mergeWarmupPrefetchResults(authResult, globalResult),
      serverResult
    ),
    clientResult
  );
}
