import { useMemo } from 'react';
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
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { useDirection } from '@/hooks/common/use-direction';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

const LINK_CONFIGS = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};

export function Sidebar() {
  const sidebar = useSidebar();
  const direction = useDirection();
  const drawerDirection = direction === 'rtl' ? 'right' : 'left';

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
      toggleOpen: sidebar.closeMobile,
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
      <div className="md:hidden">
        <Drawer
          direction={drawerDirection}
          open={sidebar.isMobileOpen}
          onOpenChange={(open) => {
            if (!open) sidebar.closeMobile();
          }}
        >
          <DrawerContent
            side={direction === 'rtl' ? 'right' : 'left'}
            showCloseButton={false}
            showDragHandle={false}
            disableSwipe={false}
            className="w-[85vw] max-w-72 gap-0 bg-background-surface p-0 flex flex-col safe-top"
          >
            <div className="flex items-center p-3 border-b border-border-default">
              <SideBarHeader sidebar={mobileSidebar} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-y-3 overflow-hidden pt-3 px-3 pb-[12px]">
              <div className="min-h-0 flex-1 overflow-y-auto hide-scrollbar">
                <NavigationLinks
                  navigationLinks={mobileNavigationLinks}
                  sidebar={mobileSidebar}
                  onNavigate={sidebar.closeMobile}
                />
              </div>
              <UpgradeReminder upgradeReminder={mobileUpgradeReminder} />
            </div>
            <ClinicSwitcher
              sidebar={mobileSidebar}
              clinicSwitcher={clinicSwitcher}
            />
          </DrawerContent>
        </Drawer>
      </div>
      <div
        className={cn(
          'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
          sidebar.isOpen ? 'w-70' : 'w-17'
        )}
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
        <ClinicSwitcher sidebar={sidebar} clinicSwitcher={clinicSwitcher} />
      </div>
    </>
  );
}
