import { useCallback, useEffect } from 'react';
import { debugAuthFlow } from '@/lib/auth-debug';
import { api as convexApi } from '@/lib/convex/api';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useConvexAuth, useQuery as useConvexQuery } from 'convex/react';
import { useAuthStore } from '@/stores/auth';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

const GUEST_AUTH_PATHS = new Set([
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/set-new-password',
  '/verify-otp'
]);

function isConvexAuthSetupSurface(pathname: string): boolean {
  return (
    pathname === '/select-clinic' ||
    pathname.startsWith('/select-clinic/') ||
    pathname === '/create-clinic' ||
    pathname.startsWith('/create-clinic/') ||
    pathname === '/setup-status' ||
    pathname.startsWith('/setup-status/')
  );
}

export function useAuthLayout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const { isLoading: isAuthLoading, isAuthenticated } = useConvexAuth();
  const currentUser = useConvexQuery(convexApi.users.getCurrentUser, {});
  const isEmailVerified = Boolean(currentUser?.emailVerificationTime);

  useEffect(() => {
    debugAuthFlow('auth-layout:state', {
      pathname,
      isAuthLoading,
      isAuthenticated,
      isLoggingOut,
      isEmailVerified
    });
  }, [isAuthLoading, isAuthenticated, isEmailVerified, isLoggingOut, pathname]);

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

    debugAuthFlow('auth-layout:auto-logout-setup-surface');
    void performConvexAuthLogout(queryClient);
  }, [isAuthLoading, isAuthenticated, isLoggingOut, pathname, queryClient]);

  const shouldShowSignOut =
    pathname.startsWith('/select-clinic') ||
    pathname.startsWith('/create-clinic') ||
    pathname.startsWith('/setup-status') ||
    pathname === '/' ||
    pathname.startsWith('/dashboard');
  const shouldRedirectGuest = GUEST_AUTH_PATHS.has(pathname);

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

  const handleSignOut = useCallback(() => {
    void performConvexAuthLogout(queryClient);
  }, [queryClient]);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
