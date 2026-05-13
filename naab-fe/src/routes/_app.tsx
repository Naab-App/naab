import {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useEffect,
  useState
} from 'react';
import { STALE_TIME } from '@/lib/convex/query-timing';
import { warmAppShellData } from '@/lib/routing/app-shell-data-warmers';
import { runAfterCurrentRouteWarmupPriority } from '@/lib/routing/current-route-warmup-priority';
import {
  hasReservationsPageWarmMountReady,
  loadReservationsPageModule,
  requestReservationsPageWarmMount,
  subscribeReservationsPageWarmMountRequests,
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
import { waitForWarmupSlot } from '@/utils/core/warmup-slot';

export const Route = createFileRoute('/_app')({
  staleTime: STALE_TIME.DEFAULT,
  errorComponent: false,
  beforeLoad: async ({ context }) => {
    await guardProtectedAppRoute();
    void runAfterCurrentRouteWarmupPriority(
      () => warmAppShellData(context.queryClient),
      { waitForFutureCurrentRouteWarmup: true }
    ).catch(() => undefined);
    void warmReservationsPageModule();
  },
  component: RouteComponent
});

const LazyCachedReservationsPage = lazy(() =>
  loadReservationsPageModule().then((module) => ({
    default: module.ReservationsPage
  }))
);

const RESERVATIONS_WARM_MOUNT_IDLE_TIMEOUT_MS = 2500;

function isReservationsPathname(pathname: string): boolean {
  return normalizePathname(pathname) === '/reservations';
}

function AppRouteOutlet() {
  const isReservationsRoute = useRouterState({
    select: (state) => isReservationsPathname(state.location.pathname)
  });
  const [hasReservationsCache, setHasReservationsCache] = useState(
    () => isReservationsRoute || hasReservationsPageWarmMountReady()
  );
  const shouldRenderReservationsCache =
    hasReservationsCache || isReservationsRoute;
  const mountReservationsCache = useCallback(() => {
    startTransition(() => {
      setHasReservationsCache(true);
    });
  }, []);

  useEffect(
    () => subscribeReservationsPageWarmMountRequests(mountReservationsCache),
    [mountReservationsCache]
  );

  useEffect(() => {
    if (isReservationsRoute && !hasReservationsCache) {
      mountReservationsCache();
    }
  }, [hasReservationsCache, isReservationsRoute, mountReservationsCache]);

  useEffect(() => {
    if (hasReservationsCache || isReservationsRoute) {
      return;
    }

    let isCancelled = false;

    void (async () => {
      await waitForWarmupSlot(RESERVATIONS_WARM_MOUNT_IDLE_TIMEOUT_MS);

      if (isCancelled) {
        return;
      }

      void requestReservationsPageWarmMount();
    })();

    return () => {
      isCancelled = true;
    };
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
            isReservationsRoute
              ? 'relative flex flex-col'
              : 'pointer-events-none absolute inset-0 flex flex-col opacity-0'
          )}
          aria-hidden={!isReservationsRoute}
          inert={!isReservationsRoute ? true : undefined}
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
            'relative flex min-h-0 min-w-0 flex-1 flex-col'
          )}
        >
          <AppRouteOutlet />
        </div>
      </div>
    </main>
  );
}
