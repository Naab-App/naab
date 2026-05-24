import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import {
  hasAdminImpersonationReturnSession,
  restoreAdminImpersonationReturnSession
} from '@/lib/convex/admin-impersonation-session';
import { clearPersistedQueryCache } from '@/lib/convex/auth-session';
import { adminUsers as adminUsersHooks } from '@/lib/convex/data/admin-users';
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
  const impersonationQuery = adminUsersHooks.useGetCurrentImpersonation({
    enabled: !session.isLoading
  });
  const isImpersonating =
    hasAdminImpersonationReturnSession() || !!impersonationQuery.data;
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

  const handleSwitchToSuperAdminMode = useCallback(() => {
    onNavigate?.();
    void navigate({ to: '/users', replace: true });
  }, [navigate, onNavigate]);

  const handleReturnToSuperAdminMode = useCallback(async () => {
    onNavigate?.();
    if (await restoreAdminImpersonationReturnSession()) {
      await clearPersistedQueryCache();
      window.location.assign('/users');

      return;
    }

    void navigate({ to: '/sign-in', replace: true });
  }, [navigate, onNavigate]);

  const { bindPress } = useMouseImmediatePress();
  const switchModePress = useMemo(
    () =>
      bindPress(
        isImpersonating
          ? handleReturnToSuperAdminMode
          : handleSwitchToSuperAdminMode
      ),
    [
      bindPress,
      handleReturnToSuperAdminMode,
      handleSwitchToSuperAdminMode,
      isImpersonating
    ]
  );
  const actionLabelKey = isImpersonating
    ? 'sidebar.superAdminModeSwitch.returnAction'
    : 'sidebar.superAdminModeSwitch.action';

  return {
    sidebar: props.sidebar,
    isSuperAdmin: isSuperAdmin || isImpersonating,
    isImpersonating,
    isLoading: session.isLoading,
    shouldAnimateOnExpand,
    switchModePress,
    actionLabelKey,
    shouldShowUpgradeReminder:
      !session.isLoading && !isSuperAdmin && !isImpersonating
  };
}
