import { useCallback, useMemo } from 'react';
import type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links';
import {
  type NavigationLinksHook,
  getLinkKey,
  getVisiblePatientLinks
} from '@/hooks/pages/_app/side-bar/navigation-links';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface NavigationLinksViewProps {
  navigationLinks: NavigationLinksHook;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export type NavigationLinksViewHook = ReturnType<typeof useNavigationLinksView>;

export function useNavigationLinksView(props: NavigationLinksViewProps) {
  const { t, filterLinks } = props.navigationLinks;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const visiblePatientLinks = useMemo(
    () => getVisiblePatientLinks(filterLinks.patient, useVisits),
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

        return {
          linkKey,
          navigationLink: {
            icon: navigationLink.icon,
            label: t(navigationLink.labelKey),
            href: navigationLink.href,
            nestedLinks
          }
        };
      }),
    [t]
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

  return {
    sidebar: props.sidebar,
    onNavigate: props.onNavigate,
    patientLinkItems,
    clinicLinkItems,
    settingsLinkItems,
    showClinicSeparator: filterLinks.clinic.length > 0,
    showSettingsSeparator: filterLinks.settings.length > 0
  };
}
