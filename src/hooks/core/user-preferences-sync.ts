import { useEffect, useRef } from 'react';
import { type ConvexUserPreferences, api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useConvexAuth } from 'convex/react';
import type { ServerUserPreferences } from '@/stores/user-preferences';
import { useUserPreferencesStore } from '@/stores/user-preferences';

function toServerUserPreferences(
  preferences: ConvexUserPreferences
): ServerUserPreferences {
  return { ...preferences } as ServerUserPreferences;
}

export function useLiveUserPreferences() {
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const preferences = useQuery(
    convexApi.userPreferences.getMy,
    isAuthenticated ? {} : 'skip'
  );
  const isLoading =
    isAuthLoading || (isAuthenticated && preferences === undefined);

  return {
    preferences: preferences ? toServerUserPreferences(preferences) : null,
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
