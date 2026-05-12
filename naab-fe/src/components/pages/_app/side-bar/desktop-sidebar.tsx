import { AssistantTrigger } from '@/components/pages/_app/side-bar/assistant-trigger';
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
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import {
  useNavigationLinks,
  useSidebarNavPathnameSync
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

const LINK_CONFIGS = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};

interface DesktopSidebarProps {
  sidebar: SidebarHook;
}

export function DesktopSidebar(props: DesktopSidebarProps) {
  useSidebarNavPathnameSync({
    sidebar: props.sidebar,
    ...LINK_CONFIGS
  });

  const navigationLinks = useNavigationLinks({
    sidebar: props.sidebar,
    ...LINK_CONFIGS
  });
  const upgradeReminder = useUpgradeReminder({ sidebar: props.sidebar });
  const clinicSwitcher = useClinicSwitcher();

  return (
    <div
      className={cn(
        'relative flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
        props.sidebar.isOpen ? 'w-70' : 'w-17'
      )}
    >
      <div className="flex flex-1 flex-col gap-y-3 overflow-hidden pt-3 px-3 pb-[12px]">
        <SideBarHeader sidebar={props.sidebar} />
        <GlobalSearch sidebar={props.sidebar} />
        <AssistantTrigger sidebar={props.sidebar} />
        <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
          <NavigationLinks
            navigationLinks={navigationLinks}
            sidebar={props.sidebar}
          />
        </div>
        <UpgradeReminder upgradeReminder={upgradeReminder} />
      </div>
      <ClinicSwitcher sidebar={props.sidebar} clinicSwitcher={clinicSwitcher} />
    </div>
  );
}
