import { useLayoutEffect } from 'react';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyReduceMotion,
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
  const reduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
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
  useLayoutEffect(() => {
    applyReduceMotion(reduceMotion);
  }, [reduceMotion]);
}
