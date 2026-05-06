import { useEffect, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import {
  isClientLogoutInProgress,
  performConvexAuthLogout
} from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { useQuery } from '@/lib/convex/hooks';

export function useRemoteSessionRevocation() {
  const authState = authHooks.useAuthState();
  const [isWatcherReady, setIsWatcherReady] = useState(false);
  const hasSeenAuthenticatedSessionRef = useRef(false);
  const shouldWatchCurrentUser =
    isWatcherReady && !authState.isLoading && authState.isAuthenticated;
  const currentUser = useQuery(
    convexApi.users.getCurrentUser,
    shouldWatchCurrentUser ? {} : 'skip'
  );

  useEffect(() => {
    setIsWatcherReady(true);
  }, []);

  useEffect(() => {
    if (!authState.isLoading && authState.isAuthenticated) {
      hasSeenAuthenticatedSessionRef.current = true;
    }
  }, [authState.isAuthenticated, authState.isLoading]);

  useEffect(() => {
    if (isClientLogoutInProgress()) {
      return;
    }

    if (
      hasSeenAuthenticatedSessionRef.current &&
      !authState.isLoading &&
      !authState.isAuthenticated
    ) {
      void performConvexAuthLogout();

      return;
    }

    if (shouldWatchCurrentUser && currentUser === null) {
      void performConvexAuthLogout();
    }
  }, [
    authState.isAuthenticated,
    authState.isLoading,
    currentUser,
    shouldWatchCurrentUser
  ]);
}
