import type { AnyRouter } from '@tanstack/react-router';

interface SentryNavigationTrackerProps {
  router: AnyRouter;
}

const lastSentryRouteKeyForTracking: string | null = null;

function normalizePathPattern(pathname: string): string {
  return pathname
    .replace(/\/[0-9a-f-]{36}/gi, '/:id')
    .replace(/\/\d+/g, '/:id');
}
