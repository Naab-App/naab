import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { UpgradeReminder } from './upgrade-reminder';
import { useBreakpoint } from '@/hooks/common';
import { useSidebar } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface SidebarProps {
  className?: string;
}

export function Sidebar(props: SidebarProps) {
  const sideBar = useSidebar();
  const { isTablet, isMobile } = useBreakpoint();
  // Allow sidebar to be toggled on tablets as well (previously always collapsed)
  const effectiveIsOpen = isTablet ? sideBar.isOpen : sideBar.isOpen;
  const effectiveSideBar = {
    ...sideBar,
    isOpen: effectiveIsOpen
  };

  return (
    <div
      className={cn(
        'relative flex flex-col h-full bg-background-surface border-e transition-all duration-300 group',
        effectiveIsOpen ? 'w-70' : 'w-17',
        props.className
      )}
    >
      <div className="flex flex-1 flex-col p-3 gap-y-3">
        <SideBarHeader sidebar={effectiveSideBar} />
        {!isMobile && <GlobalSearch sidebar={effectiveSideBar} />}
        <NavigationLinks sidebar={effectiveSideBar} />
        <UpgradeReminder sidebar={effectiveSideBar} />
      </div>
      <ClinicSwitcher sidebar={effectiveSideBar} />
    </div>
  );
}
