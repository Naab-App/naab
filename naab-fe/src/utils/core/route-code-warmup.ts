import type { AnyRouter } from '@tanstack/react-router';
import { startRouteAssetWarmup } from '@/utils/core/route-asset-warmup';
import { isRouteCodeWarmupShellRouterActive } from '@/utils/core/route-match';

type WarmableRoute = Parameters<AnyRouter['loadRouteChunk']>[0];

type IdleCapableWindow = Window &
  typeof globalThis & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number }
    ) => number;
  };

type NavigatorWithConnection = Navigator & {
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
  };
};

const ROUTE_WARMUP_PRIORITY_KEYS = [
  '/_app',
  '/_auth',
  '/_admin',
  '/',
  '/dashboard',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/set-new-password',
  '/verify-email',
  '/verify-otp',
  '/select-clinic',
  '/create-clinic',
  '/patients',
  '/patients/$patientId',
  '/reservations',
  '/sales',
  '/stock',
  '/stock/new',
  '/stock/$stockId/edit',
  '/families',
  '/families/$familyId',
  '/staff',
  '/staff/$memberId',
  '/users'
];

const ROUTE_WARMUP_SKIP_KEYS = new Set(['__root__']);
const ROUTE_WARMUP_IDLE_TIMEOUT_MS = 5_000;
const ROUTE_WARMUP_FALLBACK_DELAY_MS = 1_500;
const ROUTE_WARMUP_PAUSE_DELAY_MS = 1_000;

let didStartRouteCodeWarmup = false;

function isRouteWarmupAllowedByConnection(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (navigator as NavigatorWithConnection).connection;
  if (!connection) {
    return true;
  }

  return (
    connection.saveData !== true &&
    connection.effectiveType !== 'slow-2g' &&
    connection.effectiveType !== '2g'
  );
}

function isVisibleDocument(): boolean {
  return (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
}

function scheduleIdle(callback: () => void): void {
  const idleWindow = window as IdleCapableWindow;

  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(callback, {
      timeout: ROUTE_WARMUP_IDLE_TIMEOUT_MS
    });

    return;
  }

  window.setTimeout(callback, ROUTE_WARMUP_FALLBACK_DELAY_MS);
}

function scheduleAfterPageLoad(callback: () => void): void {
  const runOnIdle = () => {
    scheduleIdle(callback);
  };

  if (document.readyState === 'complete') {
    runOnIdle();

    return;
  }

  window.addEventListener('load', runOnIdle, { once: true });
}

function buildRouteWarmupQueue(router: AnyRouter): WarmableRoute[] {
  const routesByPath = router.routesByPath as Record<
    string,
    WarmableRoute | undefined
  >;
  const routesById = router.routesById as Record<
    string,
    WarmableRoute | undefined
  >;
  const queue: WarmableRoute[] = [];
  const queuedRoutes = new Set<WarmableRoute>();

  const shouldSkipRoute = (key: string, route: WarmableRoute) =>
    ROUTE_WARMUP_SKIP_KEYS.has(key) ||
    ROUTE_WARMUP_SKIP_KEYS.has(route.id) ||
    ROUTE_WARMUP_SKIP_KEYS.has(route.fullPath);

  const pushRoute = (route: WarmableRoute | undefined) => {
    if (!route || queuedRoutes.has(route)) {
      return;
    }

    queuedRoutes.add(route);
    queue.push(route);
  };

  for (const match of router.state.matches) {
    const route = routesById[match.routeId] ?? routesByPath[match.routeId];

    if (!route || shouldSkipRoute(match.routeId, route)) {
      continue;
    }

    pushRoute(route);
  }

  for (const key of ROUTE_WARMUP_PRIORITY_KEYS) {
    const route = routesByPath[key] ?? routesById[key];

    if (!route || shouldSkipRoute(key, route)) {
      continue;
    }

    pushRoute(route);
  }

  for (const [id, route] of Object.entries(routesById)) {
    if (!route || shouldSkipRoute(id, route)) {
      continue;
    }

    pushRoute(route);
  }

  for (const [path, route] of Object.entries(routesByPath)) {
    if (!route || shouldSkipRoute(path, route)) {
      continue;
    }

    pushRoute(route);
  }

  return queue;
}

function shouldPauseRouteWarmup(router: AnyRouter): boolean {
  return (
    !isVisibleDocument() ||
    !isRouteCodeWarmupShellRouterActive(router) ||
    router.state.status !== 'idle' ||
    router.state.isLoading
  );
}

function schedulePausedRouteWarmup(callback: () => void): void {
  window.setTimeout(callback, ROUTE_WARMUP_PAUSE_DELAY_MS);
}

export function startRouteCodeWarmup(router: AnyRouter): void {
  if (
    didStartRouteCodeWarmup ||
    typeof window === 'undefined' ||
    !isRouteWarmupAllowedByConnection()
  ) {
    return;
  }

  didStartRouteCodeWarmup = true;
  startRouteAssetWarmup();

  const queue = buildRouteWarmupQueue(router);

  const warmNextRoute = () => {
    scheduleIdle(() => {
      if (shouldPauseRouteWarmup(router)) {
        schedulePausedRouteWarmup(warmNextRoute);

        return;
      }

      const route = queue.shift();
      if (!route) {
        return;
      }

      void Promise.resolve(router.loadRouteChunk(route))
        .catch(() => undefined)
        .finally(warmNextRoute);
    });
  };

  scheduleAfterPageLoad(warmNextRoute);
}
