import type { DynamicTooltipPositionSide } from '@/@types/pages/_app/side-bar/mobile-sidebar-drawer';
import { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip-stable';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { NavigationLinks } from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { SuperAdminModeSwitch } from '@/components/pages/_app/side-bar/super-admin-mode-switch';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { UserModeSwitch } from '@/components/pages/_app/side-bar/user-mode-switch';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import type { ClinicSwitcherHook } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import { useMobileSidebarDrawer } from '@/hooks/pages/_app/side-bar/mobile-sidebar-drawer';
import type { NavigationLinksHook } from '@/hooks/pages/_app/side-bar/navigation-links';
import type { SuperAdminModeSwitchHook } from '@/hooks/pages/_app/side-bar/super-admin-mode-switch';
import type { UpgradeReminderHook } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import type { UserModeSwitchHook } from '@/hooks/pages/_app/side-bar/user-mode-switch';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

interface MobileSidebarDrawerProps {
  direction: 'ltr' | 'rtl';
  drawerDirection: 'left' | 'right';
  mobileSidebar: SidebarHook;
  isOpen: boolean;
  onClose: () => void;
  navigationLinks: NavigationLinksHook;
  tooltipSide: DynamicTooltipPositionSide;
  upgradeReminder: UpgradeReminderHook;
  superAdminModeSwitch: SuperAdminModeSwitchHook;
  userModeSwitch: UserModeSwitchHook;
  clinicSwitcher: ClinicSwitcherHook;
  showClinicSwitcher?: boolean;
  showSuperAdminModeSwitch?: boolean;
  showUserModeSwitch?: boolean;
  showUpgradeReminder?: boolean;
}

export function MobileSidebarDrawer(props: MobileSidebarDrawerProps) {
  const mobileSidebarDrawer = useMobileSidebarDrawer({
    onClose: props.onClose
  });

  return (
    <div className="md:hidden">
      <Drawer
        direction={props.drawerDirection}
        open={props.isOpen}
        onOpenChange={mobileSidebarDrawer.handleOpenChange}
      >
        <DrawerContent
          side={props.direction === 'rtl' ? 'right' : 'left'}
          showCloseButton={false}
          showDragHandle={false}
          disableSwipe={false}
          className="w-[85vw] max-w-72 gap-0 bg-background-surface p-0 flex flex-col safe-top"
          accessibilityTitle={mobileSidebarDrawer.drawerTitle}
          accessibilityDescription={mobileSidebarDrawer.drawerDescription}
        >
          <DynamicTooltipProvider side={props.tooltipSide} sideOffset={8}>
            <div className="flex items-center p-3 border-b border-border-default">
              <SideBarHeader sidebar={props.mobileSidebar} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-y-3 overflow-hidden pt-3 px-3 pb-[12px]">
              <div className="min-h-0 flex-1 overflow-y-auto hide-scrollbar">
                <NavigationLinks
                  navigationLinks={props.navigationLinks}
                  sidebar={props.mobileSidebar}
                  onNavigate={props.onClose}
                />
              </div>
              {(props.showSuperAdminModeSwitch ?? true) && (
                <SuperAdminModeSwitch
                  superAdminModeSwitch={props.superAdminModeSwitch}
                />
              )}
              {props.showUserModeSwitch && (
                <UserModeSwitch userModeSwitch={props.userModeSwitch} />
              )}
              {(props.showUpgradeReminder ?? true) &&
                props.superAdminModeSwitch.shouldShowUpgradeReminder && (
                  <UpgradeReminder upgradeReminder={props.upgradeReminder} />
                )}
            </div>
          </DynamicTooltipProvider>
          {(props.showClinicSwitcher ?? true) && (
            <DynamicTooltipProvider side={props.tooltipSide} sideOffset={8}>
              <ClinicSwitcher
                sidebar={props.mobileSidebar}
                clinicSwitcher={props.clinicSwitcher}
              />
            </DynamicTooltipProvider>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
