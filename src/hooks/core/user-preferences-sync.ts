import { useEffect, useRef } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { hooks as userPreferencesHooks } from '@/lib/convex/data/user-preferences';
import type { UserPreferencesResponse } from '@/lib/convex/data/user-preferences/types';
import type { ServerUserPreferences } from '@/stores/user-preferences';
import { useUserPreferencesStore } from '@/stores/user-preferences';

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

  return {
    preferences: preferencesQuery.data
      ? toServerUserPreferences(preferencesQuery.data)
      : null,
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

  useEffect(() => {
    if (!preferences) {
      return;
    }

    latestPreferencesRef.current = preferences;
    if (isRemoteSyncPaused) {
      return;
    }

    syncFromServer(preferences);
  }, [isRemoteSyncPaused, preferences, syncFromServer]);

  useEffect(() => {
    if (isRemoteSyncPaused || !latestPreferencesRef.current) {
      return;
    }

    syncFromServer(latestPreferencesRef.current);
  }, [isRemoteSyncPaused, syncFromServer]);
}
