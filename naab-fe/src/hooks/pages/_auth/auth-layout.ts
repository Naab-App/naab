import { useCallback, useEffect } from 'react';
import {
  isSignInSubmitInProgressActive,
  performConvexAuthLogout
} from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { useRouterState } from '@tanstack/react-router';
import { getRouteType } from '@/constants/core/route-config';
import { useAuthStore } from '@/stores/auth';
import { normalizePathname } from '@/utils/core/pathname';

function isConvexAuthSetupSurface(pathname: string): boolean {
  return (
    pathname === '/select-clinic' ||
    pathname.startsWith('/select-clinic/') ||
    pathname === '/create-clinic' ||
    pathname.startsWith('/create-clinic/')
  );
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

  const normalizedPathname = normalizePathname(pathname);
  const shouldShowSignOut =
    !isSignInSubmitInProgressActive() &&
    getRouteType(normalizedPathname) === 'setup';

  const handleSignOut = useCallback(() => {
    void performConvexAuthLogout();
  }, []);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
