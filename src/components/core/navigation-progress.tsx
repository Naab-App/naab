import { useEffect } from 'react';

import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import '@/styles/nprogress.css';

import { useRouterState } from '@tanstack/react-router';

NProgress.configure({
  showSpinner: false,
  minimum: 0.15,
  trickleSpeed: 200
});

export function NavigationProgress() {
  const isLoading = useRouterState({
    select: (state) => state.isLoading
  });

  useEffect(() => {
    if (isLoading) {
      NProgress.start();
    } else {
      NProgress.done();
    }
  }, [isLoading]);

  return null;
}
