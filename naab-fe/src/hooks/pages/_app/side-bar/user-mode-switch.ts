import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

export type UserModeSwitchHook = ReturnType<typeof useUserModeSwitch>;

interface UserModeSwitchPropsHook {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function useUserModeSwitch(props: UserModeSwitchPropsHook) {
  const navigate = useNavigate();
  const onNavigate = props.onNavigate;
  const hasBeenCollapsedRef = useRef(false);
  const prevIsOpenRef = useRef(props.sidebar.isOpen);

  useEffect(() => {
    const isOpen = props.sidebar.isOpen;
    if (prevIsOpenRef.current && !isOpen) {
      hasBeenCollapsedRef.current = true;
    }
    prevIsOpenRef.current = isOpen;
  }, [props.sidebar.isOpen]);

  const shouldAnimateOnExpand =
    hasBeenCollapsedRef.current && props.sidebar.isOpen;

  const handleSwitchToUserMode = useCallback(() => {
    onNavigate?.();
    void navigate({ to: '/', replace: true });
  }, [navigate, onNavigate]);

  const { bindPress } = useMouseImmediatePress();
  const switchModePress = useMemo(
    () => bindPress(handleSwitchToUserMode),
    [bindPress, handleSwitchToUserMode]
  );

  return {
    sidebar: props.sidebar,
    shouldAnimateOnExpand,
    switchModePress
  };
}
