import { useCallback, useEffect } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
import { clearBetterAuthCookieCache, performFullLogout } from '@/lib/logout';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useShallow } from 'zustand/react/shallow';
import { useAuthStore } from '@/stores/auth';

const GUEST_AUTH_PATHS = new Set([
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/set-new-password'
]);
const SESSION_COOKIE_CLEANUP_AUTH_PATHS = new Set(['/sign-up']);
const SESSION_COOKIE_CLEANUP_INTERVAL_MS = 1000;

export function useAuthLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const { setLoggingOut, isLoggingOut } = useAuthStore(
    useShallow((state) => ({
      setLoggingOut: state.setLoggingOut,
      isLoggingOut: state.isLoggingOut
    }))
  );

  useEffect(() => {
    if (isLoggingOut) {
      setLoggingOutGlobal(false);
      setLoggingOut(false);
    }
  }, [isLoggingOut, setLoggingOut]);

  const shouldShowSignOut =
    pathname.startsWith('/select-clinic') ||
    pathname.startsWith('/create-clinic') ||
    pathname === '/' ||
    pathname.startsWith('/dashboard');
  const shouldRedirectGuest = GUEST_AUTH_PATHS.has(pathname);

  useEffect(() => {
    if (!SESSION_COOKIE_CLEANUP_AUTH_PATHS.has(pathname)) {
      return;
    }

    clearBetterAuthCookieCache();

    const intervalId = window.setInterval(() => {
      clearBetterAuthCookieCache();
    }, SESSION_COOKIE_CLEANUP_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [pathname]);

  useEffect(() => {
    if (!shouldRedirectGuest) {
      return;
    }

    const cachedSession = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    if (!cachedSession?.data?.user?.emailVerified) {
      return;
    }

    void navigate({
      to: cachedSession.data?.session?.activeOrganizationId
        ? '/'
        : '/select-clinic',
      replace: true
    });
  }, [navigate, queryClient, shouldRedirectGuest]);

  const handleSignOut = useCallback(() => {
    performFullLogout();
  }, []);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
