import { useCallback } from 'react';
import { useRouter } from '@tanstack/react-router';

import type { FileRouteTypes } from '@/routeTree.gen';

type RoutePath = FileRouteTypes['fullPaths'];

export function usePrefetchRoute() {
  const router = useRouter();

  const prefetchRoute = useCallback(
    (to: RoutePath) => {
      void router.preloadRoute({ to }).catch((error) => {
        if (import.meta.env.DEV) {
          console.warn(`Route preload failed for "${to}"`, error);
        }
      });
    },
    [router]
  );

  return prefetchRoute;
}
