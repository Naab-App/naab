import { useLayoutEffect } from 'react';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { hooks as userPreferencesHooks } from '@/lib/convex/data/user-preferences';
import type { RemoteUserPreferences } from '@/lib/convex/data/user-preferences/types';
import {
  getServerUserPreferencesSyncKey,
  useUserPreferencesStore
} from '@/stores/user-preferences';

export function useLiveUserPreferences() {
  const { isAuthenticated, isLoading: isAuthLoading } =
    authHooks.useAuthState();
  const preferencesQuery = userPreferencesHooks.useGetUserPreferences({
    enabled: isAuthenticated
  });

  return {
    preferences: (preferencesQuery.data ??
      null) as RemoteUserPreferences | null,
    hasError: isAuthenticated && preferencesQuery.isError,
    isAuthenticated,
    isAuthLoading,
    isLoading:
      (isAuthLoading && !getCachedConvexAuthSession()?.isAuthenticated) ||
      (isAuthenticated &&
        preferencesQuery.isPending &&
        preferencesQuery.data === undefined)
  };
}

export function useUserPreferencesSync() {
  const { preferences } = useLiveUserPreferences();
  const isRemoteSyncPaused = useUserPreferencesStore(
    (state) => state.isRemoteSyncPaused
  );
  const syncFromServer = useUserPreferencesStore(
    (state) => state.syncFromServer
  );

  useLayoutEffect(() => {
    if (!isRemoteSyncPaused && preferences) {
      syncFromServer(preferences);
    }
  }, [isRemoteSyncPaused, preferences, syncFromServer]);
}

function isSyncedForUser(
  preferences: RemoteUserPreferences | null,
  userId: string,
  lastRemoteSyncUserId: string | null,
  lastRemoteSyncKey: string | null
): boolean {
  if (!preferences || preferences.userId !== userId) {
    return false;
  }

  return (
    lastRemoteSyncUserId === userId &&
    lastRemoteSyncKey === getServerUserPreferencesSyncKey(preferences)
  );
}

export function useUserPreferencesSyncStatus(options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled ?? true;
  const {
    preferences,
    hasError: hasPreferencesError,
    isAuthenticated,
    isAuthLoading
  } = useLiveUserPreferences();
  const cachedAuthSession = getCachedConvexAuthSession();
  const cachedUserId = cachedAuthSession?.user?.id ?? null;
  const currentUserQuery = authHooks.useGetCurrentUser({
    enabled: isEnabled && isAuthenticated && !cachedUserId
  });
  const lastRemoteSyncUserId = useUserPreferencesStore(
    (state) => state.lastRemoteSyncUserId
  );
  const lastRemoteSyncKey = useUserPreferencesStore(
    (state) => state.lastRemoteSyncKey
  );

  if (!isEnabled) {
    return { isReady: true };
  }

  if (isAuthLoading || !isAuthenticated) {
    if (isAuthLoading && cachedAuthSession?.isAuthenticated) {
      return { isReady: true };
    }

    return { isReady: false };
  }

  if (cachedUserId && lastRemoteSyncUserId === cachedUserId) {
    return { isReady: true };
  }

  const currentUserId = currentUserQuery.data?._id ?? cachedUserId;
  const isReady =
    !!currentUserId &&
    (lastRemoteSyncUserId === currentUserId ||
      hasPreferencesError ||
      isSyncedForUser(
        preferences,
        currentUserId,
        lastRemoteSyncUserId,
        lastRemoteSyncKey
      ));

  return { isReady };
}
