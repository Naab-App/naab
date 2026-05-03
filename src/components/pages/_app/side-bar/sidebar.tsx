import { lazy, useMemo, useState } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import {
  DynamicTooltipProvider,
  createDynamicTooltipHandle
} from '@/components/common/dynamic-tooltip';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { GlobalSearch } from '@/components/pages/_app/side-bar/global-search';
import {
  CLINIC_LINKS,
  NavigationLinks,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useSidebarToggleHotkey } from '@/hooks/pages/_app/side-bar/sidebar-toggle-hotkey';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

const LINK_CONFIGS = {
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

export function Sidebar() {
  const sidebar = useSidebar();
  const { isMobile } = useBreakpoint();
  useSidebarToggleHotkey({ sidebar });
  const direction = useDirection();
  const [isDesktopSidebarHovered, setIsDesktopSidebarHovered] = useState(false);
  const [mainTooltipHandle] = useState(createDynamicTooltipHandle);
  const [clinicTooltipHandle] = useState(createDynamicTooltipHandle);
  const drawerDirection = direction === 'rtl' ? 'right' : 'left';
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';
  const isDesktopTooltipDisabled = sidebar.isOpen || !isDesktopSidebarHovered;

  useSidebarNavPathnameSync({
    sidebar,
    ...LINK_CONFIGS
  });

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

  const mobileNavigationLinks = useNavigationLinks({
    sidebar: mobileSidebar,
    ...LINK_CONFIGS
  });
  const mobileUpgradeReminder = useUpgradeReminder({
    sidebar: mobileSidebar
  });

  const desktopNavigationLinks = useNavigationLinks({
    sidebar,
    ...LINK_CONFIGS
  });
  const desktopUpgradeReminder = useUpgradeReminder({ sidebar });
  const clinicSwitcher = useClinicSwitcher();

  return (
    <>
      {isMobile && (
        <DeferredLazyRender isOpen={sidebar.isMobileOpen} keepMountedAfterOpen>
          <LazyMobileSidebarDrawer
            direction={direction}
            drawerDirection={drawerDirection}
            mobileSidebar={mobileSidebar}
            isOpen={sidebar.isMobileOpen}
            onClose={sidebar.closeMobile}
            navigationLinks={mobileNavigationLinks}
            tooltipSide={tooltipSide}
            upgradeReminder={mobileUpgradeReminder}
            clinicSwitcher={clinicSwitcher}
          />
        </DeferredLazyRender>
      )}
      <div
        className={cn(
          'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
          sidebar.isOpen ? 'w-70' : 'w-17'
        )}
        onMouseEnter={() => {
          setIsDesktopSidebarHovered(true);
        }}
        onMouseLeave={() => {
          setIsDesktopSidebarHovered(false);
        }}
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
            <GlobalSearch sidebar={sidebar} />
            <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
              <NavigationLinks
                navigationLinks={desktopNavigationLinks}
                sidebar={sidebar}
              />
            </div>
            <UpgradeReminder upgradeReminder={desktopUpgradeReminder} />
          </div>
        </DynamicTooltipProvider>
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
      </div>
    </>
  );
}
