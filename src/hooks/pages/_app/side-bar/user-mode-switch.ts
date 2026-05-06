import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

export type UserModeSwitchHook = ReturnType<typeof useUserModeSwitch>;

interface UserModeSwitchPropsHook {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function useUserModeSwitch(props: UserModeSwitchPropsHook) {
  const navigate = useNavigate();
  const onNavigate = props.onNavigate;

  const handleSwitchToUserMode = useCallback(() => {
    onNavigate?.();
    void navigate({ to: '/', replace: true });
  }, [navigate, onNavigate]);

  return {
    sidebar: props.sidebar,
    handleSwitchToUserMode
  };
}
