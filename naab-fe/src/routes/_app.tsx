import { Suspense, lazy, useEffect, useState } from 'react';
import { STALE_TIME } from '@/lib/convex/query-timing';
import { warmAppShellData } from '@/lib/routing/app-shell-data-warmers';
import {
  loadReservationsPageModule,
  warmReservationsPageModule
} from '@/lib/routing/reservations-page-module';
import {
  Outlet,
  createFileRoute,
  useRouterState
} from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useRoutePermissionRedirect } from '@/hooks/core/route-permission-redirect';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/utils/common/cn';
import { normalizePathname } from '@/utils/core/pathname';
import { guardProtectedAppRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_app')({
  staleTime: STALE_TIME.DEFAULT,
  beforeLoad: async ({ context }) => {
    await guardProtectedAppRoute();
    void warmAppShellData(context.queryClient);
    void warmReservationsPageModule();
  },
  component: RouteComponent
});

const LazyCachedReservationsPage = lazy(() =>
  loadReservationsPageModule().then((module) => ({
    default: module.ReservationsPage
  }))
);

function isReservationsPathname(pathname: string): boolean {
  return normalizePathname(pathname) === '/reservations';
}

function AppRouteOutlet() {
  const isReservationsRoute = useRouterState({
    select: (state) => isReservationsPathname(state.location.pathname)
  });
  const [hasReservationsCache, setHasReservationsCache] =
    useState(isReservationsRoute);
  const shouldRenderReservationsCache =
    hasReservationsCache || isReservationsRoute;

  useEffect(() => {
    if (isReservationsRoute && !hasReservationsCache) {
      setHasReservationsCache(true);
    }
  }, [hasReservationsCache, isReservationsRoute]);

  return (
    <>
      {isReservationsRoute ? null : (
        <div className="contents">
          <Outlet />
        </div>
      )}
      {shouldRenderReservationsCache ? (
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1',
            isReservationsRoute ? 'flex flex-col' : 'hidden'
          )}
          aria-hidden={!isReservationsRoute}
        >
          <Suspense fallback={<ReservationsPageWarmupFallback />}>
            <LazyCachedReservationsPage />
          </Suspense>
        </div>
      ) : null}
    </>
  );
}

function ReservationsPageWarmupFallback() {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
      <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
    </div>
  );
}

function RouteComponent() {
  useDocumentTitle();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const routePermissionRedirect = useRoutePermissionRedirect();
  const shellScrollClass = useRouterState({
    select: (s) =>
      s.location.pathname === '/'
        ? 'app-shell-scroll-dashboard'
        : 'overflow-x-hidden overflow-y-auto'
  });

  if (isLoggingOut || routePermissionRedirect.isDenied) {
    return (
      <main className="flex overflow-y-hidden h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </main>
    );
  }

  return (
    <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
        <AppHeader />
        <div
          className={cn(
            shellScrollClass,
            'flex min-h-0 min-w-0 flex-1 flex-col'
          )}
        >
          <AppRouteOutlet />
        </div>
      </div>
    </main>
  );
}
