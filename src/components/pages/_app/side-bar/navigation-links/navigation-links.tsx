import { useMemo } from 'react';
import { NavigationLink } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import { Separator } from '@/components/ui/separator';
import type {
  NavigationLinkConfig,
  NavigationLinksHook
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { getLinkKey } from '@/hooks/pages/_app/side-bar/navigation-links';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';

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

const HIDDEN_LINKS_WHEN_NO_VISITS = new Set(['/reservations']);

export function NavigationLinks(props: NavigationLinksProps) {
  const { t, expandedKeys, handleToggleExpand, filterLinks } =
    props.navigationLinks;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const visiblePatientLinks = useMemo(
    () =>
      useVisits
        ? filterLinks.patient
        : filterLinks.patient.filter(
            (link) => !link.href || !HIDDEN_LINKS_WHEN_NO_VISITS.has(link.href)
          ),
    [filterLinks.patient, useVisits]
  );

  const renderLinks = (links: NavigationLinkConfig[]) =>
    links.map((navigationLink) => {
      const linkKey = getLinkKey(navigationLink);
      const nestedLinks = navigationLink.children?.map((child) => ({
        icon: child.icon,
        label: t(child.labelKey),
        href: child.href
      }));

      return (
        <NavigationLink
          key={linkKey}
          navigationLink={{
            icon: navigationLink.icon,
            label: t(navigationLink.labelKey),
            href: navigationLink.href,
            nestedLinks
          }}
          sidebar={props.sidebar}
          onNavigate={props.onNavigate}
          isExpanded={expandedKeys.includes(linkKey)}
          onToggleExpand={() => handleToggleExpand(linkKey)}
        />
      );
    });

  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {renderLinks(visiblePatientLinks)}
      {filterLinks.clinic.length > 0 && <Separator />}
      {renderLinks(filterLinks.clinic)}
      {filterLinks.settings.length > 0 && <Separator />}
      {renderLinks(filterLinks.settings)}
    </div>
  );
}
