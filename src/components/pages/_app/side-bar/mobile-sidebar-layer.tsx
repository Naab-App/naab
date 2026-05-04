import { lazy, useMemo } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import {
  CLINIC_LINKS,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useSuperAdminModeSwitch } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useUserModeSwitch } from '@/hooks/pages/_app/side-bar/user-mode-switch';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

const LINK_CONFIGS = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};
const LazyMobileSidebarDrawer = lazy(() =>
  import('@/components/pages/_app/side-bar/mobile-sidebar-drawer').then(
    (module) => ({
      default: module.MobileSidebarDrawer
    })
  )
);

interface MobileSidebarLayerProps {
  sidebar: SidebarHook;
  direction: 'ltr' | 'rtl';
}

export function MobileSidebarLayer(props: MobileSidebarLayerProps) {
  const drawerDirection = props.direction === 'rtl' ? 'right' : 'left';
  const tooltipSide = props.direction === 'rtl' ? 'left' : 'right';
  const mobileSidebar = useMemo<SidebarHook>(
    () => ({
      isOpen: true,
      isMobile: true,
      isMobileOpen: true,
      isTablet: false,
      canExpand: true,
      toggleOpen: props.sidebar.closeMobile,
      toggleWithHotkey: props.sidebar.closeMobile,
      closeMobile: props.sidebar.closeMobile
    }),
    [props.sidebar.closeMobile]
  );

  useSidebarNavPathnameSync({
    sidebar: mobileSidebar,
    ...LINK_CONFIGS
  });

  const navigationLinks = useNavigationLinks({
    sidebar: mobileSidebar,
    ...LINK_CONFIGS
  });
  const upgradeReminder = useUpgradeReminder({
    sidebar: mobileSidebar
  });
  const superAdminModeSwitch = useSuperAdminModeSwitch({
    sidebar: mobileSidebar,
    onNavigate: props.sidebar.closeMobile
  });
  const userModeSwitch = useUserModeSwitch({
    sidebar: mobileSidebar,
    onNavigate: props.sidebar.closeMobile
  });
  const clinicSwitcher = useClinicSwitcher();

  return (
    <DeferredLazyRender isOpen keepMountedAfterOpen>
      <LazyMobileSidebarDrawer
        direction={props.direction}
        drawerDirection={drawerDirection}
        mobileSidebar={mobileSidebar}
        isOpen={props.sidebar.isMobileOpen}
        onClose={props.sidebar.closeMobile}
        navigationLinks={navigationLinks}
        tooltipSide={tooltipSide}
        upgradeReminder={upgradeReminder}
        superAdminModeSwitch={superAdminModeSwitch}
        userModeSwitch={userModeSwitch}
        clinicSwitcher={clinicSwitcher}
      />
    </DeferredLazyRender>
  );
}
