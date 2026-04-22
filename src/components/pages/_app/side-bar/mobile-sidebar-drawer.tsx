import { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { NavigationLinks } from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import type { ClinicSwitcherHook } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import type { NavigationLinksHook } from '@/hooks/pages/_app/side-bar/navigation-links';
import type { UpgradeReminderHook } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import type { ComponentProps } from 'react';

type DynamicTooltipPositionSide = NonNullable<
  ComponentProps<typeof DynamicTooltipProvider>['side']
>;

interface MobileSidebarDrawerProps {
  direction: 'ltr' | 'rtl';
  drawerDirection: 'left' | 'right';
  mobileSidebar: SidebarHook;
  isOpen: boolean;
  onClose: () => void;
  navigationLinks: NavigationLinksHook;
  tooltipSide: DynamicTooltipPositionSide;
  upgradeReminder: UpgradeReminderHook;
  clinicSwitcher: ClinicSwitcherHook;
}

export function MobileSidebarDrawer(props: MobileSidebarDrawerProps) {
  return (
    <div className="md:hidden">
      <Drawer
        direction={props.drawerDirection}
        open={props.isOpen}
        onOpenChange={(open) => {
          if (!open) props.onClose();
        }}
      >
        <DrawerContent
          side={props.direction === 'rtl' ? 'right' : 'left'}
          showCloseButton={false}
          showDragHandle={false}
          disableSwipe={false}
          className="w-[85vw] max-w-72 gap-0 bg-background-surface p-0 flex flex-col safe-top"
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
              <UpgradeReminder upgradeReminder={props.upgradeReminder} />
            </div>
          </DynamicTooltipProvider>
          <DynamicTooltipProvider side={props.tooltipSide} sideOffset={8}>
            <ClinicSwitcher
              sidebar={props.mobileSidebar}
              clinicSwitcher={props.clinicSwitcher}
            />
          </DynamicTooltipProvider>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
