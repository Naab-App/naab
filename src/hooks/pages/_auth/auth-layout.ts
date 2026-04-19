import { useCallback, useEffect } from 'react';
import { setLoggingOutGlobal } from '@/api';
import { api as convexApi } from '@/lib/convex/api';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useConvexAuth, useQuery as useConvexQuery } from 'convex/react';
import { useShallow } from 'zustand/react/shallow';
import { useAuthStore } from '@/stores/auth';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';

const GUEST_AUTH_PATHS = new Set([
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/set-new-password',
  '/verify-otp'
]);

export function useAuthLayout() {
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const { setLoggingOut, isLoggingOut } = useAuthStore(
    useShallow((state) => ({
      setLoggingOut: state.setLoggingOut,
      isLoggingOut: state.isLoggingOut
    }))
  );
  const { isLoading: isAuthLoading, isAuthenticated } = useConvexAuth();
  const currentUser = useConvexQuery(convexApi.users.getCurrentUser, {});
  const isEmailVerified = Boolean(currentUser?.emailVerificationTime);

  useEffect(() => {
    if (isLoggingOut) {
      setLoggingOutGlobal(false);
      setLoggingOut(false);
    }
  }, [isLoggingOut, setLoggingOut]);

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

    if (isAuthLoading || !isAuthenticated || !isEmailVerified) {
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
    navigate,
    shouldRedirectGuest
  ]);

  const handleSignOut = useCallback(() => {
    void performConvexAuthLogout();
  }, []);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
