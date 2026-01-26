import { useEffect } from 'react';

import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor
} from '@/utils/common/apply-preferences';

export function useAppearanceSync() {
  const primaryColor = useUserPreferencesStore(
    (store) => store.appearance.primaryColor
  );
  const fontSize = useUserPreferencesStore(
    (store) => store.appearance.fontSize
  );
  useEffect(() => {
    applyPrimaryColor(primaryColor);
  }, [primaryColor]);
  useEffect(() => {
    applyFontSize(fontSize);
  }, [fontSize]);
}
