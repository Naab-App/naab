import { useCallback, useEffect, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function useSensitiveNumbers() {
  const hideByDefault = useUserPreferencesStore(
    (state) => state.appearance.hideNumbers
  );
  useRouterState({
    select: (state) => state.location.pathname
  });
  const [localVisible, setLocalVisible] = useState(false);

  useEffect(() => {
    setLocalVisible(false);
  }, []);

  const isHidden = hideByDefault && !localVisible;

  const toggle = useCallback(() => {
    setLocalVisible((prev) => !prev);
  }, []);

  const show = useCallback(() => {
    setLocalVisible(true);
  }, []);

  const hide = useCallback(() => {
    setLocalVisible(false);
  }, []);

  return {
    hideByDefault,
    isHidden,
    toggle,
    show,
    hide
  };
}
