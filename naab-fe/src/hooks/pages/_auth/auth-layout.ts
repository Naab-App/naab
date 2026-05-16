import { useCallback, useEffect } from 'react';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { getRouteType } from '@/constants/core/route-config';
import { useAuthStore } from '@/stores/auth';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

function isConvexAuthSetupSurface(pathname: string): boolean {
  return (
    pathname === '/select-clinic' ||
    pathname.startsWith('/select-clinic/') ||
    pathname === '/create-clinic' ||
    pathname.startsWith('/create-clinic/')
  );
}

export function useAuthenticatedGuestRedirect() {
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const { isLoading: isAuthLoading, isAuthenticated } =
    authHooks.useAuthState();
  const currentUser = authHooks.useGetCurrentUser({
    enabled: isAuthenticated
  }).data;
  const isEmailVerified = !!currentUser?.emailVerificationTime;
  const shouldRedirectGuest =
    getRouteType(pathname) === 'guest' && pathname !== '/oauth-callback';

  useEffect(() => {
    if (!shouldRedirectGuest) {
      return;
    }

    if (isLoggingOut || isAuthLoading || !isAuthenticated || !isEmailVerified) {
      return;
    }

    let isCancelled = false;

    void (async () => {
      const target = await resolveConvexSetupEntryPath();
      if (isCancelled) {
        return;
      }

      await navigate({
        to: target,
        replace: true
      });
    })();

    return () => {
      isCancelled = true;
    };
  }, [
    isAuthLoading,
    isAuthenticated,
    isEmailVerified,
    isLoggingOut,
    navigate,
    shouldRedirectGuest
  ]);
}

export function useAuthLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const { isLoading: isAuthLoading, isAuthenticated } =
    authHooks.useAuthState();

  useEffect(() => {
    if (isAuthLoading || isLoggingOut) {
      return;
    }
    if (isAuthenticated) {
      return;
    }
    if (!isConvexAuthSetupSurface(pathname)) {
      return;
    }

    void performConvexAuthLogout();
  }, [isAuthLoading, isAuthenticated, isLoggingOut, pathname]);

  const shouldShowSignOut =
    pathname.startsWith('/select-clinic') ||
    pathname.startsWith('/create-clinic') ||
    pathname === '/' ||
    pathname.startsWith('/dashboard');

  const handleSignOut = useCallback(() => {
    void performConvexAuthLogout();
  }, []);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
