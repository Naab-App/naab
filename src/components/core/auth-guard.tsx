import React, { useEffect } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';

import { useAuthStore } from '@/stores/auth';

const SESSION_STALE_TIME = 5 * 60 * 1000;
const AUTH_CHECK_INTERVAL = 60000;

export function AuthGuard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routerState = useRouterState();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const lastCheckRef = React.useRef(0);

  const currentPath = routerState.location.pathname;

  const isAuthRoute =
    currentPath.startsWith('/sign-in') ||
    currentPath.startsWith('/sign-up') ||
    currentPath.startsWith('/verify-email') ||
    currentPath.startsWith('/verify-otp') ||
    currentPath.startsWith('/forgot-password') ||
    currentPath.startsWith('/set-new-password');

  const {
    data: sessionData,
    isError,
    isLoading
  } = useQuery({
    queryKey: authKeys.getSession,
    queryFn: getSessionFn,
    enabled: !isAuthRoute,
    staleTime: SESSION_STALE_TIME,
    gcTime: SESSION_STALE_TIME * 2,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: false
  });

  useEffect(() => {
    if (isAuthRoute) {
      return;
    }

    if (isLoading) {
      return;
    }

    const isAuthenticated = !!sessionData?.data?.user;

    if (isError || !isAuthenticated) {
      if (isLoggingOut) {
        return;
      }
      queryClient.clear();
      navigate({ to: '/sign-in', replace: true });
    }
  }, [
    sessionData,
    isError,
    isAuthRoute,
    navigate,
    queryClient,
    isLoading,
    isLoggingOut
  ]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'accessToken' && !event.newValue) {
        queryClient.clear();
        navigate({ to: '/sign-in', replace: true });
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [navigate, queryClient]);

  useEffect(() => {
    if (isAuthRoute) {
      return;
    }

    const checkAuth = async () => {
      const now = Date.now();
      if (now - lastCheckRef.current < AUTH_CHECK_INTERVAL) {
        return;
      }
      lastCheckRef.current = now;

      try {
        const session = await getSessionFn();
        if (!session?.data?.user) {
          queryClient.clear();
          navigate({ to: '/sign-in', replace: true });
        }
      } catch {
        queryClient.clear();
        navigate({ to: '/sign-in', replace: true });
      }
    };

    const interval = setInterval(checkAuth, AUTH_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [isAuthRoute, navigate, queryClient]);

  return null;
}
