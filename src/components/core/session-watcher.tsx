import { useEffect, useRef } from 'react';

import { authClient } from '@/lib/auth-client';
import { useAuthStore } from '@/stores/auth';
import { useQueryClient } from '@tanstack/react-query';

export function SessionWatcher() {
  const queryClient = useQueryClient();
  const { data: session, isPending, error } = authClient.useSession();
  const wasAuthenticatedRef = useRef<boolean | null>(null);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);

  useEffect(() => {
    // Skip during initial loading
    if (isPending) {
      return;
    }

    const isAuthenticated = !!session?.user;

    // Track if user was previously authenticated
    if (wasAuthenticatedRef.current === null) {
      wasAuthenticatedRef.current = isAuthenticated;
      return;
    }

    // If user was authenticated but now is not, redirect to sign-in
    if (wasAuthenticatedRef.current && !isAuthenticated) {
      if (isLoggingOut) {
        wasAuthenticatedRef.current = isAuthenticated;
        return;
      }
      queryClient.clear();
      window.location.href = '/sign-in';
      return;
    }

    // Handle 401 errors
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

  return null;
}
