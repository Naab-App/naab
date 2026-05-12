import { memo, useCallback, useMemo } from 'react';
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

function NavigationLinksComponent(props: NavigationLinksProps) {
  const { t, filterLinks } = props.navigationLinks;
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

  const renderLinks = useCallback(
    (links: NavigationLinkConfig[]) =>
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
            linkKey={linkKey}
            sidebar={props.sidebar}
            onNavigate={props.onNavigate}
          />
        );
      }),
    [props.onNavigate, props.sidebar, t]
  );
  const patientLinkItems = useMemo(
    () => renderLinks(visiblePatientLinks),
    [renderLinks, visiblePatientLinks]
  );
  const clinicLinkItems = useMemo(
    () => renderLinks(filterLinks.clinic),
    [filterLinks.clinic, renderLinks]
  );
  const settingsLinkItems = useMemo(
    () => renderLinks(filterLinks.settings),
    [filterLinks.settings, renderLinks]
  );

  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {patientLinkItems}
      {filterLinks.clinic.length > 0 && <Separator />}
      {clinicLinkItems}
      {filterLinks.settings.length > 0 && <Separator />}
      {settingsLinkItems}
    </div>
  );
}

export const NavigationLinks = memo(NavigationLinksComponent);
