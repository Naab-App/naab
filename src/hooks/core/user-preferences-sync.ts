import { useEffect, useRef } from 'react';
import { type ConvexUserPreferences, api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from 'convex/react';
import type { ServerUserPreferences } from '@/stores/user-preferences';
import { useUserPreferencesStore } from '@/stores/user-preferences';

function toServerUserPreferences(
  preferences: ConvexUserPreferences
): ServerUserPreferences {
  return {
    ...preferences
  };
}

export function useLiveUserPreferences() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const preferences = useQuery(
    convexApi.userPreferences.getMy,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    preferences: preferences ? toServerUserPreferences(preferences) : null,
    isLoading: !convexAuthedQuerySkip && preferences === undefined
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
