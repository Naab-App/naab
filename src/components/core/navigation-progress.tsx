import { useEffect, useRef } from 'react';

import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import '@/styles/nprogress.css';

import { useRouterState } from '@tanstack/react-router';

const PROGRESS_DELAY_MS = 300;

NProgress.configure({
  showSpinner: false,
  minimum: 0.15,
  trickleSpeed: 200
});

export function NavigationProgress() {
  const isLoading = useRouterState({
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
    };
  }, [isLoading]);

  return null;
}
