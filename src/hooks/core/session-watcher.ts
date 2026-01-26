import { useEffect, useRef } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { authClient } from '@/lib/auth-client';
import { useAuthStore } from '@/stores/auth';

export type UseSessionWatcherHook = ReturnType<typeof useSessionWatcher>;

export function useSessionWatcher() {
  const queryClient = useQueryClient();
  const { data: session, isPending, error } = authClient.useSession();
  const wasAuthenticatedRef = useRef<boolean | null>(null);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);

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
        return;
      }
      queryClient.clear();
      window.location.href = '/sign-in';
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
        queryClient.clear();
        window.location.href = '/sign-in';
        return;
      }
    }

    wasAuthenticatedRef.current = isAuthenticated;
  }, [session, isPending, error, queryClient, isLoggingOut]);

  return {};
}
