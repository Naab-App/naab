import { useLayoutEffect, useMemo, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { auth as authHooks } from '@/lib/convex/data/auth';
import type { ConvexAuthSession } from '@/lib/convex/data/auth/types';
import { hooks as userPreferencesHooks } from '@/lib/convex/data/user-preferences';
import {
  type ServerUserPreferences,
  getServerUserPreferencesSyncKey,
  useUserPreferencesStore
} from '@/stores/user-preferences';

function isPreferencesReadyForUser(
  currentUserId: string,
  preferences: ServerUserPreferences | null,
  lastRemoteSyncUserId: string | null,
  lastRemoteSyncKey: string | null
): boolean {
  if (
    lastRemoteSyncUserId === currentUserId &&
    (!preferences || preferences.userId === currentUserId)
  ) {
    return true;
  }

  return (
    !!preferences &&
    preferences.userId === currentUserId &&
    lastRemoteSyncUserId === currentUserId &&
    lastRemoteSyncKey === getServerUserPreferencesSyncKey(preferences)
  );
}

function computeUserPreferencesSyncStatus(input: {
  enabled: boolean;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  hasPreferencesError: boolean;
  isPreferencesLoading: boolean;
  preferences: ServerUserPreferences | null;
  currentUserId: string | null;
  isCurrentUserPending: boolean;
  cachedAuthSession: ConvexAuthSession | null;
  lastRemoteSyncUserId: string | null;
  lastRemoteSyncKey: string | null;
}): { isReady: boolean; isLoading: boolean } {
  if (!input.enabled) {
    return { isReady: true, isLoading: false };
  }

  if (input.isAuthLoading || !input.isAuthenticated) {
    if (input.isAuthLoading && input.cachedAuthSession?.isAuthenticated) {
      return { isReady: true, isLoading: false };
    }

    return { isReady: false, isLoading: input.isAuthLoading };
  }

  const cachedUserId = input.cachedAuthSession?.user?.id ?? null;
  if (cachedUserId && input.lastRemoteSyncUserId === cachedUserId) {
    return { isReady: true, isLoading: false };
  }

  const currentUserId = input.currentUserId;
  if (!currentUserId) {
    return {
      isReady: false,
      isLoading: input.isCurrentUserPending || input.isPreferencesLoading
    };
  }

  if (input.hasPreferencesError) {
    return { isReady: true, isLoading: false };
  }

  const isReady = isPreferencesReadyForUser(
    currentUserId,
    input.preferences,
    input.lastRemoteSyncUserId,
    input.lastRemoteSyncKey
  );

  return {
    isReady,
    isLoading:
      input.isCurrentUserPending ||
      input.isPreferencesLoading ||
      !isReady
  };
}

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
  const { isRemoteSyncPaused, syncFromServer } = useUserPreferencesStore(
    useShallow((state) => ({
      isRemoteSyncPaused: state.isRemoteSyncPaused,
      syncFromServer: state.syncFromServer
    }))
  );
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const preferencesSyncKey = preferences
    ? getServerUserPreferencesSyncKey(preferences)
    : null;
  const lastSyncedKeyRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!preferencesSyncKey) {
      lastSyncedKeyRef.current = null;

      return;
    }
    if (isRemoteSyncPaused) {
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
  const { lastRemoteSyncUserId, lastRemoteSyncKey } = useUserPreferencesStore(
    useShallow((state) => ({
      lastRemoteSyncUserId: state.lastRemoteSyncUserId,
      lastRemoteSyncKey: state.lastRemoteSyncKey
    }))
  );

  return computeUserPreferencesSyncStatus({
    enabled: isEnabled,
    isAuthenticated,
    isAuthLoading,
    hasPreferencesError,
    isPreferencesLoading,
    preferences,
    currentUserId:
      currentUserQuery.data?._id ??
      getCachedConvexAuthSession()?.user?.id ??
      null,
    isCurrentUserPending:
      currentUserQuery.isPending && currentUserQuery.data === undefined,
    cachedAuthSession: getCachedConvexAuthSession(),
    lastRemoteSyncUserId,
    lastRemoteSyncKey
  });
}
