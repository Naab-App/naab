import { useEffect } from 'react';

import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyReduceMotion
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
  useEffect(() => {
    applyPrimaryColor(primaryColor, foregroundOverride);
  }, [primaryColor, foregroundOverride]);
  useEffect(() => {
    applyFontSize(fontSize);
  }, [fontSize]);
  useEffect(() => {
    applyReduceMotion(reduceMotion);
  }, [reduceMotion]);
}
