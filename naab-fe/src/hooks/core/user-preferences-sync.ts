import { useLayoutEffect, useMemo, useRef } from 'react';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import type { CurrentUser } from '@/lib/convex/data/auth/types';
import { hooks as userPreferencesHooks } from '@/lib/convex/data/user-preferences';
import {
  type ServerUserPreferences,
  getServerUserPreferencesSyncKey,
  useUserPreferencesStore
} from '@/stores/user-preferences';

export function useLiveUserPreferences() {
  const { isAuthenticated, isLoading: isAuthLoading } =
    authHooks.useAuthState();
  const preferencesQuery = userPreferencesHooks.useGetUserPreferences({
    enabled: isAuthenticated
  });

  const preferences = useMemo(
    () => (preferencesQuery.data as ServerUserPreferences | undefined) ?? null,
    [preferencesQuery.data]
  );

  return {
    preferences,
    preferencesError: preferencesQuery.error,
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
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const preferencesSyncKey = preferences
    ? getServerUserPreferencesSyncKey(preferences)
    : null;
  const lastSyncedKeyRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (isRemoteSyncPaused || !preferencesSyncKey) {
      return;
    }
    if (preferencesSyncKey === lastSyncedKeyRef.current) {
      return;
    }
    const latestPreferences = preferencesRef.current;
    if (!latestPreferences) {
      return;
    }
    lastSyncedKeyRef.current = preferencesSyncKey;
    syncFromServer(latestPreferences);
  }, [isRemoteSyncPaused, preferencesSyncKey, syncFromServer]);
}

export function useUserPreferencesSyncStatus(options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled ?? true;
  const readyUserIdRef = useRef<string | null>(null);
  const {
    preferences,
    hasError: hasPreferencesError,
    isAuthenticated,
    isAuthLoading,
    isLoading: isPreferencesLoading
  } = useLiveUserPreferences();
  const currentUserQuery = authHooks.useGetCurrentUser({
    enabled: isEnabled && isAuthenticated
  });
  const lastRemoteSyncUserId = useUserPreferencesStore(
    (state) => state.lastRemoteSyncUserId
  );
  const lastRemoteSyncKey = useUserPreferencesStore(
    (state) => state.lastRemoteSyncKey
  );

  if (!isEnabled) {
    readyUserIdRef.current = null;

    return { isReady: true, isLoading: false };
  }

  const cachedAuthSession = getCachedConvexAuthSession();

  if (isAuthLoading || !isAuthenticated) {
    if (!isAuthenticated) {
      readyUserIdRef.current = null;
    }

    if (isAuthLoading && cachedAuthSession?.isAuthenticated) {
      return { isReady: true, isLoading: false };
    }

    return { isReady: false, isLoading: isAuthLoading };
  }

  if (
    cachedAuthSession?.user?.id &&
    lastRemoteSyncUserId === cachedAuthSession.user.id
  ) {
    readyUserIdRef.current = cachedAuthSession.user.id;

    return { isReady: true, isLoading: false };
  }

  const currentUserId =
    (currentUserQuery.data as CurrentUser | undefined)?._id ??
    cachedAuthSession?.user?.id ??
    null;
  const isCurrentUserPending =
    currentUserQuery.isPending && currentUserQuery.data === undefined;

  if (hasPreferencesError && currentUserId) {
    readyUserIdRef.current = currentUserId;
  }

  const syncedForCurrentUser =
    !!currentUserId &&
    preferences?.userId === currentUserId &&
    lastRemoteSyncUserId === currentUserId &&
    lastRemoteSyncKey ===
      (preferences ? getServerUserPreferencesSyncKey(preferences) : null);

  if (syncedForCurrentUser) {
    readyUserIdRef.current = currentUserId;
  }

  const isReady = !!currentUserId && readyUserIdRef.current === currentUserId;

  return {
    isReady,
    isLoading:
      isCurrentUserPending ||
      (hasPreferencesError ? !currentUserId : isPreferencesLoading || !isReady)
  };
}
