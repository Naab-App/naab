import { useLayoutEffect } from 'react';
import {
  DEFAULT_APPEARANCE,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColorWithoutTransitions,
  ensureLightAppearance
} from '@/utils/common/apply-preferences';

interface AppearanceSyncOptions {
  useDefaultAppearance?: boolean;
}

export function useAppearanceSync(options: AppearanceSyncOptions = {}) {
  const useDefault = options.useDefaultAppearance ?? false;
  const primaryColor = useUserPreferencesStore((store) =>
    useDefault ? DEFAULT_APPEARANCE.primaryColor : store.appearance.primaryColor
  );
  const foregroundOverride = useUserPreferencesStore((store) =>
    useDefault
      ? DEFAULT_APPEARANCE.foregroundOverride
      : store.appearance.foregroundOverride
  );
  const fontSize = useUserPreferencesStore((store) =>
    useDefault ? DEFAULT_APPEARANCE.fontSize : store.appearance.fontSize
  );

  useLayoutEffect(() => {
    ensureLightAppearance();
    applyPrimaryColorWithoutTransitions(primaryColor, foregroundOverride);
    applyFontSize(fontSize);
  }, [primaryColor, foregroundOverride, fontSize]);
}
