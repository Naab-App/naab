import { useEffect } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { STALE_TIME } from '@/lib/convex/query-timing';
import {
  Outlet,
  createFileRoute,
  useRouter,
  useRouterState
} from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { getRouteType } from '@/constants/core/route-config';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useRoutePermissionRedirect } from '@/hooks/core/route-permission-redirect';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/utils/common/cn';
import {
  resetRouteCacheWarmup,
  startRouteCacheWarmup
} from '@/utils/core/loaders/route-cache-warmup';
import { startRouteCodeWarmup } from '@/utils/core/route-code-warmup';
import { guardProtectedAppRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_app')({
  staleTime: STALE_TIME.DEFAULT,
  errorComponent: false,
  beforeLoad: async () => {
    await guardProtectedAppRoute();
  },
  component: RouteComponent
});

function AppRouteAccessPending() {
  return (
    <main className="flex h-dvh items-center justify-center overflow-hidden">
      <div className="h-1 w-32 animate-pulse rounded-full bg-muted" />
    </main>
  );
}

function RouteComponent() {
  const router = useRouter();
  useDocumentTitle();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const session = useSession();
  const currentPathname = useRouterState({
    select: (s) => s.location.pathname
  });
  const isProtectedAppPathname = getRouteType(currentPathname) === 'protected';
  const routePermissionRedirect = useRoutePermissionRedirect({
    enabled: isProtectedAppPathname
  });
  const shellScrollClass =
    currentPathname === '/'
      ? 'app-shell-scroll-dashboard'
      : 'overflow-x-hidden overflow-y-auto';
  const routeCacheWarmupKey =
    session.isPending || !session.data?.user.id
      ? null
      : [
          session.data.user.id,
          session.data.session.activeOrganizationId ?? 'no-organization'
        ].join(':');

  useEffect(() => {
    if (isLoggingOut) {
      resetRouteCacheWarmup();

      return;
    }

    if (!isProtectedAppPathname || routePermissionRedirect.isDenied) {
      return;
    }

    startRouteCodeWarmup(router);

    if (!routeCacheWarmupKey) {
      resetRouteCacheWarmup();

      return;
    }

    startRouteCacheWarmup(router, routeCacheWarmupKey);
  }, [
    isLoggingOut,
    isProtectedAppPathname,
    routeCacheWarmupKey,
    routePermissionRedirect.isDenied,
    router
  ]);

  if (
    !isProtectedAppPathname ||
    isLoggingOut ||
    routePermissionRedirect.isDenied
  ) {
    return <AppRouteAccessPending />;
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
          <Outlet />
        </div>
      </div>
    </main>
  );
}
