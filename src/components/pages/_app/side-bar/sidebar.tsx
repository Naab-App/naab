import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { UpgradeReminder } from './upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

export function Sidebar() {
  const sideBar = useSidebar();

  return (
    <div
      className={cn(
        'relative flex flex-col h-full bg-background-surface border-e transition-all duration-300 group',
        sideBar.isOpen ? 'w-70' : 'w-17'
      )}
    >
      <div className="flex flex-1 flex-col p-3 gap-y-3">
        <SideBarHeader sidebar={sideBar} />
        <GlobalSearch sidebar={sideBar} />
        <NavigationLinks sidebar={sideBar} />
        {/* <NextAppointment sidebar={sideBar} /> */}
        <UpgradeReminder sidebar={sideBar} />
      </div>
      <ClinicSwitcher sidebar={sideBar} />
    </div>
  );
}
