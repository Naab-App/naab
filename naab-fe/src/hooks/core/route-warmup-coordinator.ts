import { useEffect } from 'react';
import { queryClient } from '@/lib/convex/client';
import {
  APP_BACKGROUND_ROUTE_DATA_WARM_PATHS,
  defaultBackgroundSearchForPath,
  warmRouteDataForPath
} from '@/lib/routing/app-route-data-warmers';
import { warmAppShellData } from '@/lib/routing/app-shell-data-warmers';
import {
  runAfterCurrentRouteWarmupPriority,
  startCurrentRouteWarmup,
  waitForCurrentRouteWarmupPriority
} from '@/lib/routing/current-route-warmup-priority';
import { warmRouteModulesInIdleBatches } from '@/lib/routing/route-module-warmers';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import { APP_RESUME_RECOVERY_EVENT } from '@/utils/core/app-resume-recovery';
import { isDashboardPath, normalizePathname } from '@/utils/core/pathname';
import { isAppRouteMatch, isAuthRouteMatch } from '@/utils/core/route-match';
import { waitForWarmupSlot } from '@/utils/core/warmup-slot';

let sessionBackgroundDataSweepComplete = false;
let sessionBackgroundDataSweepRunning = false;
const AUTH_APP_ROUTE_MODULE_WARMUP_DELAY_MS = 2500;

interface RouteWarmupCoordinatorProps {
  router: AnyRouter;
}

function isRouterOnAppRoute(router: AnyRouter): boolean {
  return router.state.matches.some((match) => isAppRouteMatch(match.routeId));
}

function isRouterOnAuthRoute(router: AnyRouter): boolean {
  return router.state.matches.some((match) => isAuthRouteMatch(match.routeId));
}

function getCurrentRouteSearchRecord(
  router: AnyRouter
): Record<string, unknown> {
  const matches = router.state.matches;
  const leaf = matches[matches.length - 1];
  const rawSearch = leaf?.search;

  return rawSearch && typeof rawSearch === 'object' && !Array.isArray(rawSearch)
    ? (rawSearch as Record<string, unknown>)
    : {};
}

function warmActiveAppRouteData(router: AnyRouter): void {
  if (!isRouterOnAppRoute(router)) {
    return;
  }

  void startCurrentRouteWarmup(() =>
    warmRouteDataForPath(
      queryClient,
      router.state.location.pathname,
      getCurrentRouteSearchRecord(router)
    )
  );
  void runAfterCurrentRouteWarmupPriority(() =>
    warmAppShellData(queryClient).catch(() => undefined)
  );
}

function scheduleAppRouteBackgroundWarmup(router: AnyRouter): () => void {
  const isWarmupAllowed = () => isRouterOnAppRoute(router);

  return scheduleAfterFirstPaint(() => {
    void (async () => {
      if (!isWarmupAllowed()) {
        return;
      }

      const activePathname = router.state.location.pathname;

      await waitForCurrentRouteWarmupPriority();

      await Promise.all([
        warmRemainingRoutesInIdleBatches(activePathname, isWarmupAllowed),
        warmRouteModulesInIdleBatches(router, activePathname, {
          isWarmupAllowed
        })
      ]);
    })().catch(() => undefined);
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
    const effectiveDefaultPath = normalizedActive;

    for (const path of APP_BACKGROUND_ROUTE_DATA_WARM_PATHS) {
      await waitForWarmupSlot();

      if (!isWarmupAllowed()) {
        return;
      }

      if (isDashboardPath(path)) {
        if (isDashboardPath(effectiveDefaultPath)) {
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
  const isAuthRoute = useRouterState({
    router: props.router,
    select: (state) =>
      state.matches.some((match) => isAuthRouteMatch(match.routeId))
  });

  useEffect(() => {
    if (!isAppRoute || !isRouterOnAppRoute(props.router)) {
      return;
    }

    warmActiveAppRouteData(props.router);
  }, [isAppRoute, locationKey, props.router]);

  useEffect(() => {
    if (!isAppRoute) {
      return;
    }

    return scheduleAppRouteBackgroundWarmup(props.router);
  }, [isAppRoute, props.router]);

  useEffect(() => {
    if (!isAppRoute) {
      return;
    }

    let cancelSchedule: (() => void) | null = null;
    const runResumeWarmup = () => {
      if (!isRouterOnAppRoute(props.router)) {
        return;
      }

      warmActiveAppRouteData(props.router);
      cancelSchedule?.();
      cancelSchedule = scheduleAppRouteBackgroundWarmup(props.router);
    };

    window.addEventListener(APP_RESUME_RECOVERY_EVENT, runResumeWarmup);

    return () => {
      window.removeEventListener(APP_RESUME_RECOVERY_EVENT, runResumeWarmup);
      cancelSchedule?.();
    };
  }, [isAppRoute, props.router]);

  useEffect(() => {
    if (!isAuthRoute || isAppRoute) {
      return;
    }

    let isCancelled = false;
    let cancelSchedule: (() => void) | null = null;
    let delayId: number | null = window.setTimeout(() => {
      delayId = null;
      if (!isWarmupAllowed()) {
        return;
      }

      cancelSchedule = scheduleAfterFirstPaint(() => {
        void (async () => {
          if (!isWarmupAllowed()) {
            return;
          }

          const activePathname = props.router.state.location.pathname;

          await warmRouteModulesInIdleBatches(props.router, activePathname, {
            isWarmupAllowed
          });
        })().catch(() => undefined);
      });
    }, AUTH_APP_ROUTE_MODULE_WARMUP_DELAY_MS);

    function isWarmupAllowed() {
      return (
        !isCancelled &&
        isRouterOnAuthRoute(props.router) &&
        !isRouterOnAppRoute(props.router)
      );
    }

    return () => {
      isCancelled = true;
      cancelSchedule?.();

      if (delayId !== null) {
        window.clearTimeout(delayId);
      }
    };
  }, [isAppRoute, isAuthRoute, locationKey, props.router]);
}
