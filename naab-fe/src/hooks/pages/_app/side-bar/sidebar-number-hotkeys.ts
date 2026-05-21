import { useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useHotkeys } from '@tanstack/react-hotkeys';
import {
  getFlatTopLevelSidebarNavHrefs,
  getVisiblePatientLinks,
  useNavigationLinks,
  type NavigationLinksPropsHook
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const sidebarNumberHotkeyOptions = {
  preventDefault: true,
  ignoreInputs: true
} as const;

export function useSidebarNumberHotkeys(props: NavigationLinksPropsHook) {
  const navigationLinks = useNavigationLinks(props);
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const navigate = useNavigate();

  const navHrefs = useMemo(() => {
    const visiblePatientLinks = getVisiblePatientLinks(
      navigationLinks.filterLinks.patient,
      useVisits
    );

    return getFlatTopLevelSidebarNavHrefs(
      visiblePatientLinks,
      navigationLinks.filterLinks.clinic,
      navigationLinks.filterLinks.settings
    );
  }, [
    navigationLinks.filterLinks.clinic,
    navigationLinks.filterLinks.patient,
    navigationLinks.filterLinks.settings,
    useVisits
  ]);

  const hotkeys = useMemo(
    () =>
      navHrefs.map((href, index) => ({
        hotkey: { key: String(index + 1), ctrl: true },
        callback: () => {
          useSidebarNavStore.getState().markPendingSidebarNavigation();
          void navigate({ to: href });
        }
      })),
    [navHrefs, navigate]
  );

  useHotkeys(hotkeys, sidebarNumberHotkeyOptions);
}
