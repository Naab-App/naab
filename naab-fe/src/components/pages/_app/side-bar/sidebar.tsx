import { lazy, memo, useMemo, useState } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import {
  DynamicTooltipProvider,
  createDynamicTooltipHandle
} from '@/components/common/dynamic-tooltip-stable';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { GlobalSearch } from '@/components/pages/_app/side-bar/global-search';
import {
  CLINIC_LINKS,
  NavigationLinks,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { SuperAdminModeSwitch } from '@/components/pages/_app/side-bar/super-admin-mode-switch';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { UserModeSwitch } from '@/components/pages/_app/side-bar/user-mode-switch';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  type NavigationLinkConfig,
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useSidebarToggleHotkey } from '@/hooks/pages/_app/side-bar/sidebar-toggle-hotkey';
import { useSuperAdminModeSwitch } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useUserModeSwitch } from '@/hooks/pages/_app/side-bar/user-mode-switch';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface SidebarLinkConfigs {
  patientLinks: NavigationLinkConfig[];
  clinicLinks: NavigationLinkConfig[];
  settingsLinks: NavigationLinkConfig[];
}

interface SidebarProps {
  linkConfigs?: SidebarLinkConfigs;
  showGlobalSearch?: boolean;
  showClinicSwitcher?: boolean;
  showSuperAdminModeSwitch?: boolean;
  showUserModeSwitch?: boolean;
  showUpgradeReminder?: boolean;
}

const DEFAULT_LINK_CONFIGS = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};
const SIDEBAR_TOOLTIP_DELAY_MS = 1000;
const LazyMobileSidebarDrawer = lazy(() =>
  import('@/components/pages/_app/side-bar/mobile-sidebar-drawer').then(
    (module) => ({
      default: module.MobileSidebarDrawer
    })
  )
);

interface SidebarNavigationLinksSectionProps extends SidebarLinkConfigs {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

function SidebarNavPathnameSync(props: SidebarNavigationLinksSectionProps) {
  useSidebarNavPathnameSync({
    sidebar: props.sidebar,
    patientLinks: props.patientLinks,
    clinicLinks: props.clinicLinks,
    settingsLinks: props.settingsLinks
  });

  return null;
}

function SidebarNavigationLinksSection(
  props: SidebarNavigationLinksSectionProps
) {
  const navigationLinks = useNavigationLinks({
    sidebar: props.sidebar,
    patientLinks: props.patientLinks,
    clinicLinks: props.clinicLinks,
    settingsLinks: props.settingsLinks
  });

  return (
    <NavigationLinks
      navigationLinks={navigationLinks}
      sidebar={props.sidebar}
      onNavigate={props.onNavigate}
    />
  );
}

interface MobileSidebarLayerProps extends SidebarLinkConfigs {
  direction: 'ltr' | 'rtl';
  drawerDirection: 'left' | 'right';
  mobileSidebar: SidebarHook;
  isOpen: boolean;
  onClose: () => void;
  tooltipSide: 'left' | 'right';
  clinicSwitcher: ReturnType<typeof useClinicSwitcher>;
  showClinicSwitcher: boolean;
  showSuperAdminModeSwitch: boolean;
  showUserModeSwitch: boolean;
  showUpgradeReminder: boolean;
}

function MobileSidebarLayer(props: MobileSidebarLayerProps) {
  const mobileNavigationLinks = useNavigationLinks({
    sidebar: props.mobileSidebar,
    patientLinks: props.patientLinks,
    clinicLinks: props.clinicLinks,
    settingsLinks: props.settingsLinks
  });
  const mobileUpgradeReminder = useUpgradeReminder({
    sidebar: props.mobileSidebar
  });
  const mobileSuperAdminModeSwitch = useSuperAdminModeSwitch({
    sidebar: props.mobileSidebar,
    onNavigate: props.onClose
  });
  const mobileUserModeSwitch = useUserModeSwitch({
    sidebar: props.mobileSidebar,
    onNavigate: props.onClose
  });

  return (
    <DeferredLazyRender isOpen={props.isOpen} keepMountedAfterOpen>
      <LazyMobileSidebarDrawer
        direction={props.direction}
        drawerDirection={props.drawerDirection}
        mobileSidebar={props.mobileSidebar}
        isOpen={props.isOpen}
        onClose={props.onClose}
        navigationLinks={mobileNavigationLinks}
        tooltipSide={props.tooltipSide}
        upgradeReminder={mobileUpgradeReminder}
        superAdminModeSwitch={mobileSuperAdminModeSwitch}
        clinicSwitcher={props.clinicSwitcher}
        showClinicSwitcher={props.showClinicSwitcher}
        showSuperAdminModeSwitch={props.showSuperAdminModeSwitch}
        userModeSwitch={mobileUserModeSwitch}
        showUserModeSwitch={props.showUserModeSwitch}
        showUpgradeReminder={props.showUpgradeReminder}
      />
    </DeferredLazyRender>
  );
}

function SidebarComponent(props?: SidebarProps) {
  const sidebar = useSidebar();
  const { isMobile } = useBreakpoint();
  useSidebarToggleHotkey({ sidebar });
  const linkConfigs = props?.linkConfigs ?? DEFAULT_LINK_CONFIGS;
  const showGlobalSearch = props?.showGlobalSearch ?? true;
  const showClinicSwitcher = props?.showClinicSwitcher ?? true;
  const showSuperAdminModeSwitch = props?.showSuperAdminModeSwitch ?? true;
  const showUserModeSwitch = props?.showUserModeSwitch ?? false;
  const showUpgradeReminder = props?.showUpgradeReminder ?? true;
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

  return (
    <>
      <SidebarNavPathnameSync sidebar={sidebar} {...linkConfigs} />
      {isMobile && (
        <MobileSidebarLayer
          direction={direction}
          drawerDirection={drawerDirection}
          mobileSidebar={mobileSidebar}
          isOpen={sidebar.isMobileOpen}
          onClose={sidebar.closeMobile}
          tooltipSide={tooltipSide}
          clinicSwitcher={clinicSwitcher}
          showClinicSwitcher={showClinicSwitcher}
          showSuperAdminModeSwitch={showSuperAdminModeSwitch}
          showUserModeSwitch={showUserModeSwitch}
          showUpgradeReminder={showUpgradeReminder}
          {...linkConfigs}
        />
      )}
      <div
        className={cn(
          'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
          sidebar.isOpen ? 'w-70' : 'w-17'
        )}
      >
        <DynamicTooltipProvider
          disabled={isDesktopTooltipDisabled}
          handle={mainTooltipHandle}
          onOpenChange={(open) => {
            if (open) {
              clinicTooltipHandle.close();
            }
          }}
          openDelay={SIDEBAR_TOOLTIP_DELAY_MS}
          side={tooltipSide}
          sideOffset={8}
        >
          <div className="flex flex-1 flex-col gap-y-3 overflow-hidden pt-3 px-3 pb-[12px]">
            <SideBarHeader sidebar={sidebar} />
            {showGlobalSearch && <GlobalSearch sidebar={sidebar} />}
            <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
              <SidebarNavigationLinksSection
                sidebar={sidebar}
                {...linkConfigs}
              />
            </div>
            {showSuperAdminModeSwitch && (
              <SuperAdminModeSwitch
                superAdminModeSwitch={desktopSuperAdminModeSwitch}
              />
            )}
            {showUserModeSwitch && (
              <UserModeSwitch userModeSwitch={desktopUserModeSwitch} />
            )}
            {showUpgradeReminder &&
              desktopSuperAdminModeSwitch.shouldShowUpgradeReminder && (
                <UpgradeReminder upgradeReminder={desktopUpgradeReminder} />
              )}
          </div>
        </DynamicTooltipProvider>
        {showClinicSwitcher && (
          <DynamicTooltipProvider
            disabled={isDesktopTooltipDisabled}
            handle={clinicTooltipHandle}
            onOpenChange={(open) => {
              if (open) {
                mainTooltipHandle.close();
              }
            }}
            openDelay={SIDEBAR_TOOLTIP_DELAY_MS}
            side={tooltipSide}
            sideOffset={8}
          >
            <ClinicSwitcher sidebar={sidebar} clinicSwitcher={clinicSwitcher} />
          </DynamicTooltipProvider>
        )}
      </div>
    </>
  );
}

export const Sidebar = memo(SidebarComponent);
