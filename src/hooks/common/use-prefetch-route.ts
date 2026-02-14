import { useCallback } from 'react';
import { useRouter } from '@tanstack/react-router';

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
