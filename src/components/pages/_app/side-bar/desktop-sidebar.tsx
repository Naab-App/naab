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
import { useNavigationLinks } from '@/hooks/pages/_app/side-bar/navigation-links';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

export function DesktopSidebar() {
  const sidebar = useSidebar();
  const navigationLinks = useNavigationLinks({
    sidebar,
    patientLinks: PATIENT_LINKS,
    clinicLinks: CLINIC_LINKS,
    settingsLinks: SETTINGS_LINKS
  });
  const upgradeReminder = useUpgradeReminder({ sidebar });

  return (
    <div
      className={cn(
        'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
        sidebar.isOpen ? 'w-70' : 'w-17'
      )}
    >
      <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-hidden">
        <SideBarHeader sidebar={sidebar} />
        <GlobalSearch sidebar={sidebar} />
        <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
          <NavigationLinks
            navigationLinks={navigationLinks}
            sidebar={sidebar}
          />
        </div>
        <UpgradeReminder upgradeReminder={upgradeReminder} />
      </div>
      <ClinicSwitcher sidebar={sidebar} />
    </div>
  );
}
