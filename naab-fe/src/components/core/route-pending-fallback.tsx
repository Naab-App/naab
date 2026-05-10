import { useEffect, useRef } from 'react';
import '@/styles/nprogress.css';
import { useRouterState } from '@tanstack/react-router';
import NProgress from 'nprogress';
import { AppHeader } from '@/components/core/app-header';
import { Layout } from '@/components/core/layout';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { getRouteType } from '@/constants/core/route-config';
import { cn } from '@/utils/common/cn';

const PROGRESS_DELAY_MS = 300;

function useAppShellScrollClass() {
  return useRouterState({
    select: (s) =>
      s.location.pathname === '/'
        ? 'app-shell-scroll-dashboard'
        : 'overflow-x-hidden overflow-y-auto'
  });
}

function useNProgress() {
  useEffect(() => {
    const timer = setTimeout(() => NProgress.start(), PROGRESS_DELAY_MS);

    return () => {
      clearTimeout(timer);
      NProgress.done();
    };
  }, []);
}

export function DefaultPendingContent() {
  useNProgress();
  const appShellScrollClass = useAppShellScrollClass();

  return (
    <div
      className={cn(
        appShellScrollClass,
        'flex min-h-0 flex-1 items-center justify-center'
      )}
    >
      <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
    </div>
  );
}

export function RoutePendingFallback() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const appShellScrollClass = useAppShellScrollClass();
  const contentRef = useRef<HTMLDivElement>(null);

  useNProgress();

  const routeType = getRouteType(pathname);
  const isAppRoute = routeType === 'protected';

  if (isAppRoute) {
    return (
      <>
        <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
          <Sidebar />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
            <AppHeader />
            <div
              ref={contentRef}
              className={cn(
                appShellScrollClass,
                'flex min-h-0 min-w-0 flex-1 items-center justify-center'
              )}
            >
              <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
            </div>
          </div>
        </main>
        <Layout />
      </>
    );
  }

  return (
    <>
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </div>
      <Layout />
    </>
  );
}
