import { useLayoutEffect } from 'react';
import {
  DEFAULT_APPEARANCE,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyPrimaryColorWithoutTransitions,
  stripLegacyDarkSchemeClasses
} from '@/utils/common/apply-preferences';

interface AppearanceSyncOptions {
  useDefaultAppearance?: boolean;
  disableTransitions?: boolean;
}

export function useAppearanceSync(options: AppearanceSyncOptions = {}) {
  const disableTransitions = options.disableTransitions ?? false;
  const primaryColor = useUserPreferencesStore(
    (store) => store.appearance.primaryColor
  );
  const foregroundOverride = useUserPreferencesStore(
    (store) => store.appearance.foregroundOverride
  );
  const fontSize = useUserPreferencesStore(
    (store) => store.appearance.fontSize
  );
  const effectivePrimaryColor = options.useDefaultAppearance
    ? DEFAULT_APPEARANCE.primaryColor
    : primaryColor;
  const effectiveForegroundOverride = options.useDefaultAppearance
    ? DEFAULT_APPEARANCE.foregroundOverride
    : foregroundOverride;
  const effectiveFontSize = options.useDefaultAppearance
    ? DEFAULT_APPEARANCE.fontSize
    : fontSize;
  useLayoutEffect(() => {
    stripLegacyDarkSchemeClasses();
  }, []);
  useLayoutEffect(() => {
    if (disableTransitions) {
      applyPrimaryColorWithoutTransitions(
        effectivePrimaryColor,
        effectiveForegroundOverride
      );

      return;
    }

    applyPrimaryColor(effectivePrimaryColor, effectiveForegroundOverride);
  }, [disableTransitions, effectivePrimaryColor, effectiveForegroundOverride]);
  useLayoutEffect(() => {
    applyFontSize(effectiveFontSize);
  }, [effectiveFontSize]);
}
