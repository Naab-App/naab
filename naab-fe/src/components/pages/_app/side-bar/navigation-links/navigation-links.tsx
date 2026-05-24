import { memo } from 'react';
import { NavigationLink } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import { Separator } from '@/components/ui/separator';
import type { NavigationLinksHook } from '@/hooks/pages/_app/side-bar/navigation-links';
import { useNavigationLinksView } from '@/hooks/pages/_app/side-bar/navigation-links-view';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

export {
  ADMIN_LINKS,
  CLINIC_LINKS,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/constants/core/navigation-links';

interface NavigationLinksProps {
  navigationLinks: NavigationLinksHook;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

function NavigationLinksComponent(props: NavigationLinksProps) {
  const navigationLinksView = useNavigationLinksView(props);

  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {navigationLinksView.patientLinkItems.map((item) => (
        <NavigationLink
          key={item.linkKey}
          navigationLink={item.navigationLink}
          linkKey={item.linkKey}
          sidebar={navigationLinksView.sidebar}
          onNavigate={navigationLinksView.onNavigate}
        />
      ))}
      {navigationLinksView.showClinicSeparator ? <Separator /> : null}
      {navigationLinksView.clinicLinkItems.map((item) => (
        <NavigationLink
          key={item.linkKey}
          navigationLink={item.navigationLink}
          linkKey={item.linkKey}
          sidebar={navigationLinksView.sidebar}
          onNavigate={navigationLinksView.onNavigate}
        />
      ))}
      {navigationLinksView.showSettingsSeparator ? <Separator /> : null}
      {navigationLinksView.settingsLinkItems.map((item) => (
        <NavigationLink
          key={item.linkKey}
          navigationLink={item.navigationLink}
          linkKey={item.linkKey}
          sidebar={navigationLinksView.sidebar}
          onNavigate={navigationLinksView.onNavigate}
        />
      ))}
    </div>
  );
}

export const NavigationLinks = memo(NavigationLinksComponent);
