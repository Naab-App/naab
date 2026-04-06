import { useEffect } from 'react';
import { logNavigation } from '@/integrations/sentry/logger';
import { trackPageView } from '@/integrations/sentry/metrics';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';

interface SentryNavigationTrackerProps {
  router: AnyRouter;
}

let lastSentryRouteKeyForTracking: string | null = null;

function normalizePathPattern(pathname: string): string {
  return pathname
    .replace(/\/[0-9a-f-]{36}/gi, '/:id')
    .replace(/\/\d+/g, '/:id');
}

export function SentryNavigationTracker(props: SentryNavigationTrackerProps) {
  const routeKey = useRouterState({
    router: props.router,
    select: (state) => {
      const nonRoot = state.matches.filter((m) => m.routeId !== '__root__');
      if (nonRoot.length > 0) {
        return nonRoot.map((m) => m.routeId).join('/');
      }

      return normalizePathPattern(state.location.pathname);
    }
  });

  useEffect(() => {
    if (lastSentryRouteKeyForTracking === routeKey) {
      return;
    }
    const from = lastSentryRouteKeyForTracking;
    trackPageView(routeKey);
    if (from !== null) {
      logNavigation(from, routeKey);
    }
    lastSentryRouteKeyForTracking = routeKey;
  }, [routeKey]);

  return null;
}
