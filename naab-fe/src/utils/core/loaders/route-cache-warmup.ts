import { queryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { prefetchDirectWarmupQueries } from '@/lib/convex/data/warmup/prefetch-direct';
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
import { isAdminRouteMatch, isAppRouteMatch } from '@/utils/core/route-match';

type RouteCacheWarmupScope = 'app' | 'admin';

const ACTIVE_CLINIC_WAIT_MS = 15_000;
const ACTIVE_CLINIC_POLL_MS = 200;
const WARMUP_RETRY_DELAY_MS = 2_000;
const MAX_WARMUP_ATTEMPTS = 4;

let activeSessionKey: string | null = null;
let warmupRunId = 0;
let warmupCompletedForRunId: number | null = null;
let warmupInProgress = false;

function clearWarmupRunState(): void {
  warmupRunId += 1;
  warmupCompletedForRunId = null;
  warmupInProgress = false;
}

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

  await queryClient
    .fetchQuery({
      ...clinicQueries.active(undefined, true)
    })
    .catch(() => undefined);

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
  const { matches } = router.state;

  if (matches.some((match) => isAdminRouteMatch(match.routeId))) {
    return 'admin';
  }

  if (matches.some((match) => isAppRouteMatch(match.routeId))) {
    return 'app';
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

function scheduleWarmupRetry(
  runWarmup: (attempt: number) => void,
  attempt: number
): void {
  if (attempt + 1 >= MAX_WARMUP_ATTEMPTS) {
    return;
  }

  window.setTimeout(() => {
    runWarmup(attempt + 1);
  }, WARMUP_RETRY_DELAY_MS);
}

async function runAppRouteCacheWarmup(
  runId: number
): Promise<WarmupPrefetchResult | null> {
  if (!(await waitForActiveClinic())) {
    warnRouteCacheWarmup('skipped: active clinic not available');

    return null;
  }

  const result = await prefetchDirectWarmupQueries();

  return runId === warmupRunId ? result : null;
}

export function resetRouteCacheWarmup(): void {
  activeSessionKey = null;
  clearWarmupRunState();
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
    clearWarmupRunState();
  }

  const scope = getRouteCacheWarmupScope(router);
  if (!scope) {
    return;
  }

  if (scope === 'admin') {
    warnRouteCacheWarmup('admin warmup not implemented via client prefetch');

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
          const warmupResult = await runAppRouteCacheWarmup(runId);
          const succeeded =
            warmupResult !== null &&
            warmupResult.fetched + warmupResult.cached > 0;
          if (succeeded) {
            warmupCompletedForRunId = runId;
          } else {
            scheduleWarmupRetry(runWarmup, attempt);
          }
        } catch (error) {
          warnRouteCacheWarmup('failed', error);
          scheduleWarmupRetry(runWarmup, attempt);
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
