import { queryClient, readStoredConvexAuthTokens } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import {
  prefetchAuthWarmupQueries,
  prefetchDirectWarmupQueries
} from '@/lib/convex/data/warmup/prefetch-direct';
import type { WarmupPrefetchResult } from '@/lib/convex/data/warmup/prefetch-query-specs';
import type { AnyRouter } from '@tanstack/react-router';
import { resetDashboardRouteWarmup } from '@/utils/core/loaders/dashboard-route-data';
import {
  isRouteWarmupAllowedByConnection,
  isVisibleDocument,
  scheduleAfterPageLoad,
  scheduleIdle,
  schedulePausedRouteWarmup
} from '@/utils/core/loaders/route-warmup-idle';
import {
  isAdminRouteMatch,
  isAppRouteMatch,
  isAuthRouteMatch
} from '@/utils/core/route-match';

type RouteCacheWarmupScope = 'app' | 'admin' | 'auth';

const ACTIVE_CLINIC_WAIT_MS = 15_000;
const ACTIVE_CLINIC_POLL_MS = 200;
const WARMUP_RETRY_DELAY_MS = 2_000;
const MAX_WARMUP_ATTEMPTS = 4;

let activeSessionKey: string | null = null;
let warmupRunId = 0;
let warmupCompletedForRunId: number | null = null;
let warmupInProgress = false;

function isActiveClinicCached(): boolean {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );

  return !!activeClinic?.id;
}

async function waitForActiveClinic(): Promise<boolean> {
  if (isActiveClinicCached()) {
    return true;
  }

  try {
    await queryClient.fetchQuery({
      ...clinicQueries.active(undefined, true)
    });
  } catch {
    void 0;
  }

  if (isActiveClinicCached()) {
    return true;
  }

  const deadline = Date.now() + ACTIVE_CLINIC_WAIT_MS;
  while (Date.now() < deadline) {
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, ACTIVE_CLINIC_POLL_MS);
    });
    if (isActiveClinicCached()) {
      return true;
    }
  }

  return false;
}

function shouldPauseRouteCacheWarmup(router: AnyRouter): boolean {
  if (!isVisibleDocument()) {
    return true;
  }

  // Child route loaders (e.g. dashboard gate) set isLoading; do not block idle
  // table prefetch for the rest of the app while those loaders run.
  return (
    router.state.status === 'pending' || router.state.isTransitioning === true
  );
}

function getRouteCacheWarmupScope(
  router: AnyRouter
): RouteCacheWarmupScope | null {
  if (router.state.matches.some((match) => isAdminRouteMatch(match.routeId))) {
    return 'admin';
  }

  if (router.state.matches.some((match) => isAppRouteMatch(match.routeId))) {
    return 'app';
  }

  if (router.state.matches.some((match) => isAuthRouteMatch(match.routeId))) {
    return 'auth';
  }

  return null;
}

function warnRouteCacheWarmup(message: string, error?: unknown): void {
  if (!import.meta.env.DEV) {
    return;
  }

  if (error !== undefined) {
    console.warn(`[route-cache-warmup] ${message}`, error);

    return;
  }

  console.warn(`[route-cache-warmup] ${message}`);
}

async function runRouteCacheWarmupAttempt(
  scope: RouteCacheWarmupScope,
  runId: number
): Promise<WarmupPrefetchResult | null> {
  if (scope === 'auth') {
    if (!readStoredConvexAuthTokens()) {
      warnRouteCacheWarmup('skipped: auth session not available');

      return null;
    }

    const result = await prefetchAuthWarmupQueries();
    if (runId !== warmupRunId) {
      return null;
    }

    return result;
  }

  if (scope === 'app') {
    const hasActiveClinic = await waitForActiveClinic();
    if (!hasActiveClinic) {
      warnRouteCacheWarmup('skipped: active clinic not available');

      return null;
    }

    const result = await prefetchDirectWarmupQueries();
    if (runId !== warmupRunId) {
      return null;
    }

    return result;
  }

  warnRouteCacheWarmup('admin warmup not implemented via client prefetch');

  return null;
}

export function resetRouteCacheWarmup(): void {
  activeSessionKey = null;
  warmupRunId += 1;
  warmupCompletedForRunId = null;
  warmupInProgress = false;
  resetDashboardRouteWarmup();
}

export function startRouteCacheWarmup(
  router: AnyRouter,
  sessionKey: string
): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (!isRouteWarmupAllowedByConnection()) {
    return;
  }

  if (activeSessionKey !== sessionKey) {
    activeSessionKey = sessionKey;
    warmupRunId += 1;
    warmupCompletedForRunId = null;
    warmupInProgress = false;
  }

  const scope = getRouteCacheWarmupScope(router);
  if (!scope) {
    return;
  }

  const runId = warmupRunId;
  if (warmupCompletedForRunId === runId || warmupInProgress) {
    return;
  }

  const runWarmup = (attempt = 0) => {
    scheduleIdle(() => {
      if (runId !== warmupRunId) {
        return;
      }

      if (shouldPauseRouteCacheWarmup(router)) {
        schedulePausedRouteWarmup(() => {
          runWarmup(attempt);
        });

        return;
      }

      if (warmupInProgress) {
        return;
      }

      warmupInProgress = true;

      void (async () => {
        try {
          const warmupResult = await runRouteCacheWarmupAttempt(scope, runId);
          const succeeded =
            warmupResult !== null &&
            warmupResult.fetched + warmupResult.cached > 0;
          if (succeeded) {
            warmupCompletedForRunId = runId;
          } else if (attempt + 1 < MAX_WARMUP_ATTEMPTS) {
            window.setTimeout(() => {
              runWarmup(attempt + 1);
            }, WARMUP_RETRY_DELAY_MS);
          }
        } catch (error) {
          warnRouteCacheWarmup('failed', error);
          if (attempt + 1 < MAX_WARMUP_ATTEMPTS) {
            window.setTimeout(() => {
              runWarmup(attempt + 1);
            }, WARMUP_RETRY_DELAY_MS);
          }
        } finally {
          warmupInProgress = false;
        }
      })();
    });
  };

  scheduleAfterPageLoad(() => {
    runWarmup(0);
  });
}
