import { useCallback, useState } from 'react';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useSensitiveNumbers() {
  const hideByDefault = useUserPreferencesStore(
    (state) => state.appearance.hideNumbers
  );
  const [localVisible, setLocalVisible] = useState(false);
  const toggle = useCallback(() => setLocalVisible((prev) => !prev), []);
  const show = useCallback(() => setLocalVisible(true), []);

  return {
    hideByDefault,
    isHidden: hideByDefault && !localVisible,
    toggle,
    show
  };
}
