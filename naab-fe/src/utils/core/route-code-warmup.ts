import type { AnyRouter } from '@tanstack/react-router';
import {
  isRouteWarmupAllowedByConnection,
  isVisibleDocument,
  scheduleAfterPageLoad,
  scheduleIdle,
  schedulePausedRouteWarmup
} from '@/utils/core/loaders/route-warmup-idle';
import { startRouteAssetWarmup } from '@/utils/core/route-asset-warmup';
import { isRouteCodeWarmupShellRouterActive } from '@/utils/core/route-match';

type WarmableRoute = Parameters<AnyRouter['loadRouteChunk']>[0];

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

let didStartRouteCodeWarmup = false;

function shouldSkipRouteWarmup(key: string, route: WarmableRoute): boolean {
  return (
    ROUTE_WARMUP_SKIP_KEYS.has(key) ||
    ROUTE_WARMUP_SKIP_KEYS.has(route.id) ||
    ROUTE_WARMUP_SKIP_KEYS.has(route.fullPath)
  );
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

  const enqueue = (key: string, route: WarmableRoute | undefined) => {
    if (!route || queuedRoutes.has(route) || shouldSkipRouteWarmup(key, route)) {
      return;
    }

    queuedRoutes.add(route);
    queue.push(route);
  };

  for (const match of router.state.matches) {
    enqueue(
      match.routeId,
      routesById[match.routeId] ?? routesByPath[match.routeId]
    );
  }

  for (const key of ROUTE_WARMUP_PRIORITY_KEYS) {
    enqueue(key, routesByPath[key] ?? routesById[key]);
  }

  for (const route of Object.values(routesById)) {
    if (route) {
      enqueue(route.id, route);
    }
  }

  for (const route of Object.values(routesByPath)) {
    if (route) {
      enqueue(route.fullPath, route);
    }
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
