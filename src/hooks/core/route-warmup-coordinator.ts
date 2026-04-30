import { useEffect } from 'react';
import { queryClient } from '@/lib/convex/client';
import {
  APP_BACKGROUND_ROUTE_DATA_WARM_PATHS,
  defaultBackgroundSearchForPath,
  warmRouteDataForPath
} from '@/lib/routing/app-route-data-warmers';
import { warmRouteModulesInIdleBatches } from '@/lib/routing/route-module-warmers';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

let sessionBackgroundDataSweepComplete = false;
let sessionBackgroundDataSweepRunning = false;

interface RouteWarmupCoordinatorProps {
  router: AnyRouter;
}

function isAppRouteMatch(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

function isRouterOnAppRoute(router: AnyRouter): boolean {
  return router.state.matches.some((match) => isAppRouteMatch(match.routeId));
}

function normalizePathname(pathname: string): string {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function waitForWarmupSlot(timeoutMs = 1500): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof window === 'undefined') {
      resolve();

      return;
    }

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => resolve(), { timeout: timeoutMs });

      return;
    }

    globalThis.setTimeout(resolve, 32);
  });
}

async function warmRemainingRoutesInIdleBatches(
  activeNormalizedPath: string,
  isWarmupAllowed: () => boolean
): Promise<void> {
  if (
    sessionBackgroundDataSweepComplete ||
    sessionBackgroundDataSweepRunning ||
    !isWarmupAllowed()
  ) {
    return;
  }

  sessionBackgroundDataSweepRunning = true;

  try {
    const warmedOnceRefPathnames = new Set<string>();
    const normalizedActive = normalizePathname(activeNormalizedPath);
    const effectiveDefaultPath =
      normalizedActive === '/' ? '/dashboard' : normalizedActive;

    for (const path of APP_BACKGROUND_ROUTE_DATA_WARM_PATHS) {
      await waitForWarmupSlot();

      if (!isWarmupAllowed()) {
        return;
      }

      if (path === '/' || path === '/dashboard') {
        if (
          effectiveDefaultPath === '/' ||
          effectiveDefaultPath === '/dashboard'
        ) {
          continue;
        }
      }

      if (normalizePathname(path) === effectiveDefaultPath) {
        continue;
      }

      const routeKey = `${path}:${JSON.stringify(defaultBackgroundSearchForPath(path))}`;
      if (warmedOnceRefPathnames.has(routeKey)) {
        continue;
      }

      warmedOnceRefPathnames.add(routeKey);

      await warmRouteDataForPath(
        queryClient,
        path,
        defaultBackgroundSearchForPath(path)
      ).catch(() => undefined);
    }

    sessionBackgroundDataSweepComplete = true;
  } finally {
    sessionBackgroundDataSweepRunning = false;
  }
}

export function useRouteWarmupCoordinator(props: RouteWarmupCoordinatorProps) {
  const locationKey = useRouterState({
    router: props.router,
    select: (state) => state.location.href
  });
  const isAppRoute = useRouterState({
    router: props.router,
    select: (state) =>
      state.matches.some((match) => isAppRouteMatch(match.routeId))
  });

  useEffect(() => {
    if (!isAppRoute || !isRouterOnAppRoute(props.router)) {
      return;
    }

    const matches = props.router.state.matches;
    const leaf = matches[matches.length - 1];
    const rawSearch = leaf?.search;
    const searchRecord =
      rawSearch && typeof rawSearch === 'object' && !Array.isArray(rawSearch)
        ? (rawSearch as Record<string, unknown>)
        : {};

    void warmRouteDataForPath(
      queryClient,
      props.router.state.location.pathname,
      searchRecord
    ).catch(() => undefined);
  }, [isAppRoute, locationKey, props.router]);

  useEffect(() => {
    if (!isAppRoute) {
      return;
    }

    const isWarmupAllowed = () => isRouterOnAppRoute(props.router);
    const cancelSchedule = scheduleAfterFirstPaint(() => {
      void (async () => {
        if (!isWarmupAllowed()) {
          return;
        }

        const activePathname = props.router.state.location.pathname;

        await warmRouteModulesInIdleBatches(props.router, activePathname, {
          isWarmupAllowed
        });
        await warmRemainingRoutesInIdleBatches(activePathname, isWarmupAllowed);
      })().catch(() => undefined);
    });

    return cancelSchedule;
  }, [isAppRoute, props.router]);
}
