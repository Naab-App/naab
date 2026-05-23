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

export function useAuthLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const { isLoading: isAuthLoading, isAuthenticated } =
    authHooks.useAuthState();

  const normalizedPathname = normalizePathname(pathname);
  const isSetupRoute = getRouteType(normalizedPathname) === 'setup';

  useEffect(() => {
    if (isAuthLoading || isLoggingOut || isAuthenticated || !isSetupRoute) {
      return;
    }

    void performConvexAuthLogout();
  }, [isAuthLoading, isAuthenticated, isLoggingOut, isSetupRoute]);

  const shouldShowSignOut =
    !isSignInSubmitInProgressActive() && isSetupRoute;

  const handleSignOut = useCallback(() => {
    void performConvexAuthLogout();
  }, []);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
