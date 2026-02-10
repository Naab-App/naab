import { useEffect, useRef } from 'react';

import '@/styles/nprogress.css';

import type { AnyRouter } from '@tanstack/react-router';
import { useRouterState } from '@tanstack/react-router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

const PROGRESS_DELAY_MS = 300;

NProgress.configure({
  showSpinner: false,
  minimum: 0.15,
  trickleSpeed: 200
});

interface NavigationProgressProps {
  router?: AnyRouter;
}

export function NavigationProgress(props: NavigationProgressProps) {
  const isLoading = useRouterState({
    router: props.router,
    select: (state) => state.isLoading
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isLoading) {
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

      // If this component ever unmounts mid-navigation (eg. Suspense fallback),
      // make sure we don't leave the progress bar stuck.
      NProgress.done();
    };
  }, [isLoading]);

  return null;
}
