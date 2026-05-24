import { memo } from 'react';
import { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip-stable';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { GlobalSearch } from '@/components/pages/_app/side-bar/global-search';
import { MobileSidebarDrawer } from '@/components/pages/_app/side-bar/mobile-sidebar-drawer';
import { NavigationLinks } from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { SuperAdminModeSwitch } from '@/components/pages/_app/side-bar/super-admin-mode-switch';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { UserModeSwitch } from '@/components/pages/_app/side-bar/user-mode-switch';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  type NavigationLinkConfig,
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import {
  SIDEBAR_TOOLTIP_DELAY_MS,
  type SidebarAppOptions,
  type SidebarLinkConfigs,
  useSidebarApp
} from '@/hooks/pages/_app/side-bar/sidebar-app';
import { useSuperAdminModeSwitch } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useUserModeSwitch } from '@/hooks/pages/_app/side-bar/user-mode-switch';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

export type { SidebarLinkConfigs } from '@/hooks/pages/_app/side-bar/sidebar-app';

interface SidebarProps extends SidebarAppOptions {}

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
    <MobileSidebarDrawer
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
  );
}

function SidebarComponent(props?: SidebarProps) {
  const sidebarApp = useSidebarApp(props);

  return (
    <>
      <SidebarNavPathnameSync
        sidebar={sidebarApp.sidebar}
        {...sidebarApp.linkConfigs}
      />
      {sidebarApp.isMobile && (
        <MobileSidebarLayer
          direction={sidebarApp.direction}
          drawerDirection={sidebarApp.drawerDirection}
          mobileSidebar={sidebarApp.mobileSidebar}
          isOpen={sidebarApp.sidebar.isMobileOpen}
          onClose={sidebarApp.sidebar.closeMobile}
          tooltipSide={sidebarApp.tooltipSide}
          clinicSwitcher={sidebarApp.clinicSwitcher}
          showClinicSwitcher={sidebarApp.showClinicSwitcher}
          showSuperAdminModeSwitch={sidebarApp.showSuperAdminModeSwitch}
          showUserModeSwitch={sidebarApp.showUserModeSwitch}
          showUpgradeReminder={sidebarApp.showUpgradeReminder}
          {...sidebarApp.linkConfigs}
        />
      )}
      <div
        className={cn(
          'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
          sidebarApp.sidebar.isOpen ? 'w-70' : 'w-17'
        )}
      >
        <DynamicTooltipProvider
          disabled={sidebarApp.isDesktopTooltipDisabled}
          handle={sidebarApp.mainTooltipHandle}
          onOpenChange={(open) => {
            if (open) {
              sidebarApp.clinicTooltipHandle.close();
            }
          }}
          openDelay={SIDEBAR_TOOLTIP_DELAY_MS}
          side={sidebarApp.tooltipSide}
          sideOffset={8}
        >
          <div className="flex flex-1 flex-col gap-y-3 overflow-hidden pt-3 px-3 pb-3">
            <SideBarHeader sidebar={sidebarApp.sidebar} />
            {sidebarApp.showGlobalSearch && (
              <GlobalSearch sidebar={sidebarApp.sidebar} />
            )}
            <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
              <SidebarNavigationLinksSection
                sidebar={sidebarApp.sidebar}
                {...sidebarApp.linkConfigs}
              />
            </div>
            {sidebarApp.showSuperAdminModeSwitch && (
              <SuperAdminModeSwitch
                superAdminModeSwitch={sidebarApp.desktopSuperAdminModeSwitch}
              />
            )}
            {sidebarApp.showUserModeSwitch && (
              <UserModeSwitch userModeSwitch={sidebarApp.desktopUserModeSwitch} />
            )}
            {sidebarApp.showDesktopUpgradeReminder && (
              <UpgradeReminder upgradeReminder={sidebarApp.desktopUpgradeReminder} />
            )}
          </div>
        </DynamicTooltipProvider>
        {sidebarApp.showClinicSwitcher && (
          <DynamicTooltipProvider
            disabled={sidebarApp.isDesktopTooltipDisabled}
            handle={sidebarApp.clinicTooltipHandle}
            onOpenChange={(open) => {
              if (open) {
                sidebarApp.mainTooltipHandle.close();
              }
            }}
            openDelay={SIDEBAR_TOOLTIP_DELAY_MS}
            side={sidebarApp.tooltipSide}
            sideOffset={8}
          >
            <ClinicSwitcher
              sidebar={sidebarApp.sidebar}
              clinicSwitcher={sidebarApp.clinicSwitcher}
            />
          </DynamicTooltipProvider>
        )}
      </div>
    </>
  );
}

export const Sidebar = memo(SidebarComponent);
