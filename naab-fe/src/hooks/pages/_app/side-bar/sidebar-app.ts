import { useMemo, useState } from 'react';
import { createDynamicTooltipHandle } from '@/components/common/dynamic-tooltip-stable';
import {
  CLINIC_LINKS,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/constants/core/navigation-links';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links';
import { useSidebarNumberHotkeys } from '@/hooks/pages/_app/side-bar/sidebar-number-hotkeys';
import { useSidebarToggleHotkey } from '@/hooks/pages/_app/side-bar/sidebar-toggle-hotkey';
import { useSuperAdminModeSwitch } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useUserModeSwitch } from '@/hooks/pages/_app/side-bar/user-mode-switch';
import { useSidebar, type SidebarHook } from '@/hooks/pages/_app/sidebar';

export const SIDEBAR_TOOLTIP_DELAY_MS = 1000;

export interface SidebarLinkConfigs {
  patientLinks: NavigationLinkConfig[];
  clinicLinks: NavigationLinkConfig[];
  settingsLinks: NavigationLinkConfig[];
}

export interface SidebarAppOptions {
  linkConfigs?: SidebarLinkConfigs;
  showGlobalSearch?: boolean;
  showClinicSwitcher?: boolean;
  showSuperAdminModeSwitch?: boolean;
  showUserModeSwitch?: boolean;
  showUpgradeReminder?: boolean;
}

const DEFAULT_LINK_CONFIGS: SidebarLinkConfigs = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};

export type SidebarAppHook = ReturnType<typeof useSidebarApp>;

export function useSidebarApp(options?: SidebarAppOptions) {
  const sidebar = useSidebar();
  const { isMobile } = useBreakpoint();
  const linkConfigs = options?.linkConfigs ?? DEFAULT_LINK_CONFIGS;
  useSidebarToggleHotkey({ sidebar });
  useSidebarNumberHotkeys({ sidebar, ...linkConfigs });
  const showGlobalSearch = options?.showGlobalSearch ?? true;
  const showClinicSwitcher = options?.showClinicSwitcher ?? true;
  const showSuperAdminModeSwitch = options?.showSuperAdminModeSwitch ?? true;
  const showUserModeSwitch = options?.showUserModeSwitch ?? false;
  const showUpgradeReminder = options?.showUpgradeReminder ?? true;
  const direction = useDirection();
  const [mainTooltipHandle] = useState(createDynamicTooltipHandle);
  const [clinicTooltipHandle] = useState(createDynamicTooltipHandle);
  const drawerDirection = direction === 'rtl' ? 'right' : 'left';
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';
  const isDesktopTooltipDisabled = sidebar.isOpen;

  const mobileSidebar = useMemo<SidebarHook>(
    () => ({
      isOpen: true,
      isMobile: true,
      isMobileOpen: true,
      isTablet: false,
      canExpand: true,
      toggleOpen: sidebar.closeMobile,
      toggleWithHotkey: sidebar.closeMobile,
      closeMobile: sidebar.closeMobile
    }),
    [sidebar.closeMobile]
  );
  const desktopUpgradeReminder = useUpgradeReminder({ sidebar });
  const desktopSuperAdminModeSwitch = useSuperAdminModeSwitch({ sidebar });
  const desktopUserModeSwitch = useUserModeSwitch({ sidebar });
  const clinicSwitcher = useClinicSwitcher();
  const showDesktopUpgradeReminder =
    showUpgradeReminder &&
    desktopSuperAdminModeSwitch.shouldShowUpgradeReminder;

  return {
    sidebar,
    isMobile,
    linkConfigs,
    showGlobalSearch,
    showClinicSwitcher,
    showSuperAdminModeSwitch,
    showUserModeSwitch,
    showUpgradeReminder,
    direction,
    drawerDirection,
    tooltipSide,
    isDesktopTooltipDisabled,
    mainTooltipHandle,
    clinicTooltipHandle,
    mobileSidebar,
    desktopUpgradeReminder,
    desktopSuperAdminModeSwitch,
    desktopUserModeSwitch,
    clinicSwitcher,
    showDesktopUpgradeReminder
  };
}
