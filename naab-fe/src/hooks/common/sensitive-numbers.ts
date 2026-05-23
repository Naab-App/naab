import type { SensitiveNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { useCallback, useEffect, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useSensitiveNumbers(): SensitiveNumbersState {
  const hideByDefault = useUserPreferencesStore(
    (state) => state.appearance.hideNumbers
  );
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [localVisible, setLocalVisible] = useState(false);
  useEffect(() => setLocalVisible(false), [pathname]);
  const toggle = useCallback(() => setLocalVisible((prev) => !prev), []);
  const show = useCallback(() => setLocalVisible(true), []);
  const hide = useCallback(() => setLocalVisible(false), []);

  return {
    hideByDefault,
    isHidden: hideByDefault && !localVisible,
    toggle,
    show,
    hide
  };
}
