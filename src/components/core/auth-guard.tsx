import { useEffect, useRef } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
import { useAuthStore } from '@/stores/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';

const AUTH_CHECK_INTERVAL = 30000; // 30 seconds

export function AuthGuard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routerState = useRouterState();
  const lastCheckRef = useRef<number>(Date.now());
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);

  const currentPath = routerState.location.pathname;

  // Skip auth check for auth routes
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
    staleTime: AUTH_CHECK_INTERVAL,
    gcTime: AUTH_CHECK_INTERVAL * 2,
    refetchInterval: AUTH_CHECK_INTERVAL,
    refetchOnWindowFocus: true,
    retry: false
  });

  useEffect(() => {
    if (isAuthRoute) {
      return;
    }

    // Don't redirect while still loading - wait for query to complete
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
  }, [sessionData, isError, isAuthRoute, navigate, queryClient, isLoading, isLoggingOut]);

  // Listen for storage events (logout from another tab)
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

  // Periodic auth check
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
