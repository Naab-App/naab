import { useEffect, useMemo } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/common/permissions';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import {
  type NavigationLinkConfig,
  filterNavigationLinksByPermission,
  findActiveGroupKey,
  getLinkKey,
  isNavigationGroupActiveForPathname
} from '@/hooks/pages/_app/side-bar/navigation-links.logic';
import { useSidebarNavStore } from '@/stores/sidebar-nav';

export type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links.logic';
export type NavigationLinksHook = ReturnType<typeof useNavigationLinks>;

interface NavigationLinksPropsHook {
  sidebar: SidebarHook;
  patientLinks: NavigationLinkConfig[];
  clinicLinks: NavigationLinkConfig[];
  settingsLinks: NavigationLinkConfig[];
}

const sidebarNavPathnameSyncRef = {
  isFirstPathnameEffect: true,
  prevPathname: ''
};

export function useSidebarNavPathnameSync(props: NavigationLinksPropsHook) {
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [...props.patientLinks, ...props.clinicLinks, ...props.settingsLinks],
    [props.patientLinks, props.clinicLinks, props.settingsLinks]
  );

  const activeGroupKeyForPath = useMemo(
    () => findActiveGroupKey(currentPathname, allConfigLinks),
    [currentPathname, allConfigLinks]
  );

  const setExpandedKeysWithContext = useSidebarNavStore(
    (state) => state.setExpandedKeysWithContext
  );

  useEffect(() => {
    const pathnameChanged =
      sidebarNavPathnameSyncRef.prevPathname !== currentPathname;
    sidebarNavPathnameSyncRef.prevPathname = currentPathname;
    if (!pathnameChanged && !sidebarNavPathnameSyncRef.isFirstPathnameEffect) {
      return;
    }

    sidebarNavPathnameSyncRef.isFirstPathnameEffect = false;
    const fromSidebar = useSidebarNavStore.getState().pendingSidebarNavigation;
    setExpandedKeysWithContext(
      (prev) => {
        const filtered = prev.filter((key) => {
          const link = allConfigLinks.find((l) => getLinkKey(l) === key);
          if (!link?.children?.length) {
            return false;
          }

          return isNavigationGroupActiveForPathname(currentPathname, link);
        });
        if (
          activeGroupKeyForPath &&
          !filtered.includes(activeGroupKeyForPath)
        ) {
          return [...filtered, activeGroupKeyForPath];
        }

        return filtered;
      },
      { mode: 'pathname', pathnameFromSidebar: fromSidebar }
    );
  }, [
    currentPathname,
    activeGroupKeyForPath,
    allConfigLinks,
    setExpandedKeysWithContext
  ]);
}

export function useNavigationLinks(props: NavigationLinksPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();

  const filterLinks = useMemo(
    () => ({
      patient: filterNavigationLinksByPermission(
        props.patientLinks,
        permissions.permissionsData,
        permissions.isPermissionsReady
      ),
      clinic: filterNavigationLinksByPermission(
        props.clinicLinks,
        permissions.permissionsData,
        permissions.isPermissionsReady
      ),
      settings: filterNavigationLinksByPermission(
        props.settingsLinks,
        permissions.permissionsData,
        permissions.isPermissionsReady
      )
    }),
    [
      permissions.isPermissionsReady,
      permissions.permissionsData,
      props.patientLinks,
      props.clinicLinks,
      props.settingsLinks
    ]
  );

  return {
    t,
    filterLinks,
    getLinkKey
  };
}

export { getLinkKey };
