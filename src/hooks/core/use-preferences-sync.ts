import { useCallback, useEffect, useRef } from 'react';

import {
  type UpdateUserPreferencesRequest,
  getUserPreferencesFn,
  updateUserPreferencesFn,
  userPreferencesKeys
} from '@/api/user-preferences';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';

import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyFontSize,
  applyLanguageDirection,
  applyPrimaryColor,
  applyThemeMode
} from '@/utils/common/apply-preferences';

export function usePreferencesSync() {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const hasSyncedRef = useRef(false);
  const previousUserIdRef = useRef<string | null>(null);

  const syncPreferences = useCallback(async () => {
    const store = useUserPreferencesStore.getState();
    const { dirtyFields, appearance, syncFromServer, clearDirtyFields } = store;

    try {
      const serverPrefs = await getUserPreferencesFn();

      queryClient.setQueryData(userPreferencesKeys.detail(), serverPrefs);

      const updates: UpdateUserPreferencesRequest = {};
      if (dirtyFields.theme) {
        updates.theme = appearance.theme;
      }
      if (dirtyFields.language) {
        updates.language = appearance.language;
      }

      if (Object.keys(updates).length > 0) {
        const updatedPrefs = await updateUserPreferencesFn(updates);
        queryClient.setQueryData(userPreferencesKeys.detail(), updatedPrefs);
        clearDirtyFields();

        applyThemeMode(appearance.theme);
        applyLanguageDirection(appearance.language);
        applyPrimaryColor(updatedPrefs.primaryColor);
        applyFontSize(updatedPrefs.fontSize);
      } else {
        syncFromServer({
          primaryColor: serverPrefs.primaryColor,
          fontSize: serverPrefs.fontSize,
          theme: serverPrefs.theme,
          language: serverPrefs.language,
          starredColors: serverPrefs.starredColors
        });

        applyThemeMode(serverPrefs.theme);
        applyLanguageDirection(serverPrefs.language);
        applyPrimaryColor(serverPrefs.primaryColor);
        applyFontSize(serverPrefs.fontSize);
      }
    } catch (error) {
      console.error('Failed to sync preferences:', error);
    }
  }, [queryClient]);

  useEffect(() => {
    const userId = session?.user?.id ?? null;
    const wasLoggedIn = previousUserIdRef.current !== null;
    const isLoggedIn = userId !== null;
    const userChanged = previousUserIdRef.current !== userId;

    if (isLoggedIn && (!hasSyncedRef.current || userChanged)) {
      hasSyncedRef.current = true;
      syncPreferences();
    }

    if (wasLoggedIn && !isLoggedIn) {
      hasSyncedRef.current = false;
    }

    previousUserIdRef.current = userId;
  }, [session?.user?.id, syncPreferences]);

  return { syncPreferences };
}
