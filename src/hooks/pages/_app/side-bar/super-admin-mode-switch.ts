import { useCallback } from 'react';
import {
  hasAdminImpersonationReturnSession,
  restoreAdminImpersonationReturnSession
} from '@/lib/convex/admin-impersonation-session';
import { clearPersistedQueryCache } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import { useNavigate } from '@tanstack/react-router';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

export type SuperAdminModeSwitchHook = ReturnType<
  typeof useSuperAdminModeSwitch
>;

interface SuperAdminModeSwitchPropsHook {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function useSuperAdminModeSwitch(props: SuperAdminModeSwitchPropsHook) {
  const navigate = useNavigate();
  const session = useSession();
  const isSuperAdmin = session.data?.user.isSuperAdmin === true;
  const isImpersonating = hasAdminImpersonationReturnSession();
  const onNavigate = props.onNavigate;

  const handleSwitchToSuperAdminMode = useCallback(() => {
    onNavigate?.();
    void navigate({ to: '/users', replace: true });
  }, [navigate, onNavigate]);

  const handleReturnToSuperAdminMode = useCallback(async () => {
    onNavigate?.();
    if (await restoreAdminImpersonationReturnSession()) {
      clearPersistedQueryCache();
      window.location.assign('/users');

      return;
    }

    void navigate({ to: '/sign-in', replace: true });
  }, [navigate, onNavigate]);

  return {
    sidebar: props.sidebar,
    isSuperAdmin: isSuperAdmin || isImpersonating,
    isImpersonating,
    isLoading: session.isLoading,
    handleSwitchToSuperAdminMode,
    handleReturnToSuperAdminMode,
    shouldShowUpgradeReminder:
      !session.isLoading && !isSuperAdmin && !isImpersonating
  };
}
