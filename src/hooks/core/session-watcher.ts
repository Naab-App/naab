import { useEffect, useRef } from 'react';

import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { useSession } from '@/hooks/common/use-session';
import { useAuthStore } from '@/stores/auth';

export type UseSessionWatcherHook = ReturnType<typeof useSessionWatcher>;

export function useSessionWatcher() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: session, isPending, error } = useSession();
  const wasAuthenticatedRef = useRef<boolean | null>(null);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);

  useEffect(() => {
    if (isPending) {
      return;
    }

    const isAuthenticated = !!session?.user;

    if (wasAuthenticatedRef.current === null) {
      wasAuthenticatedRef.current = isAuthenticated;
      return;
    }

    if (wasAuthenticatedRef.current && !isAuthenticated) {
      if (isLoggingOut) {
        wasAuthenticatedRef.current = isAuthenticated;
        setLoggingOut(false);
        return;
      }
      setLoggingOutGlobal(true);
      queryClient.cancelQueries();
      queryClient.clear();
      navigate({ to: '/sign-in', replace: true });
      return;
    }

    if (error) {
      const errorMessage = error.message?.toLowerCase() || '';
      if (
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('401') ||
        errorMessage.includes('session') ||
        errorMessage.includes('token')
      ) {
        if (isLoggingOut) {
          wasAuthenticatedRef.current = isAuthenticated;
          return;
        }
        setLoggingOutGlobal(true);
        queryClient.cancelQueries();
        queryClient.clear();
        navigate({ to: '/sign-in', replace: true });
        return;
      }
    }

    wasAuthenticatedRef.current = isAuthenticated;
  }, [session, isPending, error, queryClient, isLoggingOut, setLoggingOut, navigate]);

  return {};
}
