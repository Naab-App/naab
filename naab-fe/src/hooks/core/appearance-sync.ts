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
  const useDefaultAppearance = options.useDefaultAppearance ?? false;
  const primaryColor = useUserPreferencesStore((store) =>
    useDefaultAppearance
      ? DEFAULT_APPEARANCE.primaryColor
      : store.appearance.primaryColor
  );
  const foregroundOverride = useUserPreferencesStore((store) =>
    useDefaultAppearance
      ? DEFAULT_APPEARANCE.foregroundOverride
      : store.appearance.foregroundOverride
  );
  const fontSize = useUserPreferencesStore((store) =>
    useDefaultAppearance
      ? DEFAULT_APPEARANCE.fontSize
      : store.appearance.fontSize
  );

  useLayoutEffect(() => {
    ensureLightAppearance();
    if (disableTransitions) {
      applyPrimaryColorWithoutTransitions(primaryColor, foregroundOverride);
    } else {
      applyPrimaryColor(primaryColor, foregroundOverride);
    }
    applyFontSize(fontSize);
  }, [disableTransitions, primaryColor, foregroundOverride, fontSize]);
}
