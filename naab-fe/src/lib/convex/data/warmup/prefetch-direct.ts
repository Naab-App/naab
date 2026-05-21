import { queryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import {
  getIdleAppWarmupPaths,
  normalizeAppWarmupPath
} from '@/lib/convex/data/warmup/app-warmup-paths';
import {
  type WarmupPrefetchResult,
  prefetchWarmupQuerySpecs
} from '@/lib/convex/data/warmup/prefetch-query-specs';
import { prefetchServerWarmupForPaths } from '@/lib/convex/data/warmup/server-warmup';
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

/**
 * Idle app warmup: BE path grouping for all table routes (default), or a subset
 * when `pathnames` is passed (e.g. route loader for one page).
 */
export async function prefetchDirectWarmupQueries(
  pathnames?: readonly string[]
): Promise<WarmupPrefetchResult> {
  const emptyResult: WarmupPrefetchResult = {
    cached: 0,
    fetched: 0,
    failed: 0
  };
  const activeClinicId = getActiveClinicIdFromCache();

  if (!activeClinicId) {
    return emptyResult;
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
    return {
      cached: serverResult.cached,
      fetched: serverResult.fetched,
      failed: serverResult.failed
    };
  }

  const clientResult = await prefetchClientWarmupForPaths(
    pathsNeedingClientFallback,
    activeClinicId
  );

  return mergeWarmupPrefetchResults(serverResult, clientResult);
}
