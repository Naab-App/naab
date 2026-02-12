import { useCallback } from 'react';

import { useRouter } from '@tanstack/react-router';

/**
 * Returns a function that prefetches a route's loader data.
 *
 * Uses `router.preloadRoute` which triggers the target route's loader,
 * effectively warming the TanStack Query cache for the destination page.
 *
 * Designed for non-`<Link>` elements (buttons, breadcrumbs, menu items).
 * For `<Link>` components, use the built-in `preload="intent"` prop instead
 * (the router default already enables this).
 */
export function usePrefetchRoute() {
  const router = useRouter();

  const prefetchRoute = useCallback(
    (to: string) => {
      void router.preloadRoute({ to }).catch(() => undefined);
    },
    [router]
  );

  return prefetchRoute;
}
