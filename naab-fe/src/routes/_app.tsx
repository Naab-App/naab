import { useEffect, useState } from 'react';
import { STALE_TIME } from '@/lib/convex/query-timing';
import {
  Outlet,
  createFileRoute,
  isRedirect,
  useRouter,
  useRouterState
} from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useRoutePermissionRedirect } from '@/hooks/core/route-permission-redirect';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/utils/common/cn';
import { startRouteCodeWarmup } from '@/utils/core/route-code-warmup';
import { guardProtectedAppRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_app')({
  staleTime: STALE_TIME.DEFAULT,
  errorComponent: false,
  component: RouteComponent
});

type ProtectedAppRouteAccessState = 'checking' | 'ready' | 'redirecting';
const APP_ROUTE_PENDING_CARD_COUNT = 4;

function AppRouteContentPending() {
  return (
    <div className="flex min-h-full flex-1 flex-col gap-4 p-4 sm:p-6">
      <div className="h-5 w-48 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: APP_ROUTE_PENDING_CARD_COUNT }).map(
          (_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-lg border border-border-default bg-background-surface"
            />
          )
        )}
      </div>
      <div className="min-h-0 flex-1 animate-pulse rounded-lg border border-border-default bg-background-surface" />
    </div>
  );
}

function useProtectedAppRouteAccess(): ProtectedAppRouteAccessState {
  const router = useRouter();
  const [accessState, setAccessState] =
    useState<ProtectedAppRouteAccessState>('checking');
  const [accessError, setAccessError] = useState<unknown>(null);

  useEffect(() => {
    if (accessState !== 'checking') {
      return;
    }

    let isActive = true;

    const finishReady = () => {
      if (isActive) {
        setAccessState('ready');
      }
    };

    const handleAccessError = (error: unknown) => {
      if (!isActive) {
        return;
      }

      if (isRedirect(error)) {
        const redirectOptions = error.options as Parameters<
          typeof router.navigate
        >[0];

        setAccessState('redirecting');
        void router.navigate(redirectOptions).then(
          () => {
            if (isActive) {
              setAccessState('checking');
            }
          },
          (navigationError: unknown) => {
            if (isActive) {
              setAccessError(navigationError);
            }
          }
        );

        return;
      }

      setAccessError(error);
    };

    setAccessError(null);

    try {
      void Promise.resolve(guardProtectedAppRoute()).then(
        finishReady,
        handleAccessError
      );
    } catch (error) {
      handleAccessError(error);
    }

    return () => {
      isActive = false;
    };
  }, [accessState, router]);

  if (accessError) {
    throw accessError;
  }

  return accessState;
}

function RouteComponent() {
  const router = useRouter();
  useDocumentTitle();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const protectedAppRouteAccess = useProtectedAppRouteAccess();
  const isRouteAccessReady = protectedAppRouteAccess === 'ready';
  const routePermissionRedirect = useRoutePermissionRedirect({
    enabled: isRouteAccessReady
  });
  const shellScrollClass = useRouterState({
    select: (s) =>
      s.location.pathname === '/'
        ? 'app-shell-scroll-dashboard'
        : 'overflow-x-hidden overflow-y-auto'
  });

  useEffect(() => {
    if (
      !isRouteAccessReady ||
      routePermissionRedirect.isDenied ||
      isLoggingOut
    ) {
      return;
    }

    startRouteCodeWarmup(router);
  }, [
    isLoggingOut,
    isRouteAccessReady,
    routePermissionRedirect.isDenied,
    router
  ]);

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
          {isRouteAccessReady && !routePermissionRedirect.isDenied ? (
            <Outlet />
          ) : (
            <AppRouteContentPending />
          )}
        </div>
      </div>
    </main>
  );
}
