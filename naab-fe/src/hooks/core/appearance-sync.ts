import { useLayoutEffect } from 'react';
import {
  DEFAULT_APPEARANCE,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyPrimaryColorWithoutTransitions,
  ensureLightAppearance
} from '@/utils/common/apply-preferences';

interface AppearanceSyncOptions {
  useDefaultAppearance?: boolean;
  disableTransitions?: boolean;
}

export function useAppearanceSync(options: AppearanceSyncOptions = {}) {
  const disableTransitions = options.disableTransitions ?? false;
  const stored = useUserPreferencesStore((store) => store.appearance);
  const { primaryColor, foregroundOverride, fontSize } =
    options.useDefaultAppearance ? DEFAULT_APPEARANCE : stored;

  useLayoutEffect(() => {
    ensureLightAppearance();
  }, []);

  useLayoutEffect(() => {
    if (disableTransitions) {
      applyPrimaryColorWithoutTransitions(primaryColor, foregroundOverride);
    } else {
      applyPrimaryColor(primaryColor, foregroundOverride);
    }
    applyFontSize(fontSize);
  }, [disableTransitions, primaryColor, foregroundOverride, fontSize]);
}
