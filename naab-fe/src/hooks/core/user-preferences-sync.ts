import { useLayoutEffect, useRef } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { hooks as userPreferencesHooks } from '@/lib/convex/data/user-preferences';
import type { UserPreferencesResponse } from '@/lib/convex/data/user-preferences/types';
import {
  type ServerUserPreferences,
  getServerUserPreferencesSyncKey,
  useUserPreferencesStore
} from '@/stores/user-preferences';

function toServerUserPreferences(
  preferences: UserPreferencesResponse
): ServerUserPreferences {
  return { ...preferences } as ServerUserPreferences;
}

export function useLiveUserPreferences() {
  const { isAuthenticated, isLoading: isAuthLoading } =
    authHooks.useAuthState();
  const preferencesQuery = userPreferencesHooks.useGetUserPreferences({
    enabled: isAuthenticated
  });
  const isLoading =
    isAuthLoading || (isAuthenticated && preferencesQuery.isPending);
  const hasError = isAuthenticated && preferencesQuery.isError;

  return {
    preferences: preferencesQuery.data
      ? toServerUserPreferences(preferencesQuery.data)
      : null,
    preferencesError: preferencesQuery.error,
    hasError,
    isAuthenticated,
    isAuthLoading,
    isLoading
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
  const latestPreferencesRef = useRef<ServerUserPreferences | null>(null);

  useLayoutEffect(() => {
    if (!preferences) {
      return;
    }

    latestPreferencesRef.current = preferences;
    if (isRemoteSyncPaused) {
      return;
    }

    syncFromServer(preferences);
  }, [isRemoteSyncPaused, preferences, syncFromServer]);

  useLayoutEffect(() => {
    if (isRemoteSyncPaused || !latestPreferencesRef.current) {
      return;
    }

    syncFromServer(latestPreferencesRef.current);
  }, [isRemoteSyncPaused, syncFromServer]);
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

  if (isAuthLoading || !isAuthenticated) {
    if (!isAuthenticated) {
      readyUserIdRef.current = null;
    }

    return { isReady: false, isLoading: isAuthLoading };
  }

  const currentUserId = currentUserQuery.data?._id ?? null;
  if (hasPreferencesError && currentUserId) {
    readyUserIdRef.current = currentUserId;
  }

  const hasCurrentUserPreferences =
    !!currentUserId && preferences?.userId === currentUserId;
  const currentPreferencesSyncKey = preferences
    ? getServerUserPreferencesSyncKey(preferences)
    : null;
  const hasSyncedCurrentPreferences =
    hasCurrentUserPreferences &&
    lastRemoteSyncUserId === currentUserId &&
    lastRemoteSyncKey === currentPreferencesSyncKey;
  if (hasSyncedCurrentPreferences) {
    readyUserIdRef.current = currentUserId;
  }

  const isReady = !!currentUserId && readyUserIdRef.current === currentUserId;

  return {
    isReady,
    isLoading:
      currentUserQuery.isPending ||
      (hasPreferencesError ? !currentUserId : isPreferencesLoading || !isReady)
  };
}
