import { useLayoutEffect } from 'react';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  stripLegacyDarkSchemeClasses
} from '@/utils/common/apply-preferences';

export function useAppearanceSync() {
  const primaryColor = useUserPreferencesStore(
    (store) => store.appearance.primaryColor
  );
  const foregroundOverride = useUserPreferencesStore(
    (store) => store.appearance.foregroundOverride
  );
  const fontSize = useUserPreferencesStore(
    (store) => store.appearance.fontSize
  );
  useLayoutEffect(() => {
    stripLegacyDarkSchemeClasses();
  }, []);
  useLayoutEffect(() => {
    applyPrimaryColor(primaryColor, foregroundOverride);
  }, [primaryColor, foregroundOverride]);
  useLayoutEffect(() => {
    applyFontSize(fontSize);
  }, [fontSize]);
}
