import { useCallback, useEffect } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
import { authClient } from '@/lib/auth-client';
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
    pathname.startsWith('/dashboard');
  const shouldRedirectGuest = GUEST_AUTH_PATHS.has(pathname);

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
        ? '/dashboard'
        : '/select-clinic',
      replace: true
    });
  }, [navigate, queryClient, shouldRedirectGuest]);

  const handleSignOut = useCallback(() => {
    setLoggingOutGlobal(true);
    setLoggingOut(true);
    queryClient.cancelQueries();
    queryClient.clear();
    navigate({ to: '/sign-in', replace: true });
    authClient.signOut().catch(() => undefined);
  }, [setLoggingOut, queryClient, navigate]);

  return {
    shouldShowSignOut,
    handleSignOut,
    isLoggingOut
  };
}
