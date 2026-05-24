import { useEffect } from 'react';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';
import NProgress from 'nprogress';

NProgress.configure({ showSpinner: false });

interface NavigationProgressProps {
  router: AnyRouter;
}

export function NavigationProgress(props: NavigationProgressProps) {
  const isNavigating = useRouterState({
    router: props.router,
    select: (state) =>
      state.status === 'pending' || state.isTransitioning
  });

  useEffect(() => {
    if (!isNavigating) {
      return;
    }

    const timerId = setTimeout(() => NProgress.start(), 400);

    return () => {
      clearTimeout(timerId);
      NProgress.done();
    };
  }, [isNavigating]);

  return null;
}
