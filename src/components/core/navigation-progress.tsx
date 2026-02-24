import { useEffect, useRef } from 'react';
import '@/styles/nprogress.css';
import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

const PROGRESS_DELAY_MS = 50;

NProgress.configure({
  showSpinner: false,
  minimum: 0.15,
  trickleSpeed: 200
});

interface NavigationProgressProps {
  router?: AnyRouter;
}

export function NavigationProgress(props: NavigationProgressProps) {
  const isNavigating = useRouterState({
    router: props.router,
    select: (state) =>
      state.status === 'pending' || state.isLoading || state.isTransitioning
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isNavigating) {
      timerRef.current = setTimeout(() => {
        NProgress.start();
      }, PROGRESS_DELAY_MS);
    } else {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      NProgress.done();
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      NProgress.done();
    };
  }, [isNavigating]);

  return null;
}
