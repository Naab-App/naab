import { useEffect, useMemo } from 'react';
import type { PermissionRequirement } from '@/@types/common/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import { usePermissions } from '@/hooks/common/permissions';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import {
  type PermissionData,
  canAccess
} from '@/utils/core/permissions/permission-evaluator';

type Route = FileRouteTypes['fullPaths'];

const HIDDEN_LINKS_WHEN_NO_VISITS = new Set<Route>(['/reservations']);

export function getVisiblePatientLinks(
  filteredPatientLinks: NavigationLinkConfig[],
  useVisits: boolean
): NavigationLinkConfig[] {
  if (useVisits) {
    return filteredPatientLinks;
  }

  return filteredPatientLinks.filter(
    (link) => !link.href || !HIDDEN_LINKS_WHEN_NO_VISITS.has(link.href)
  );
}

export function getFlatTopLevelSidebarNavHrefs(
  patientLinks: NavigationLinkConfig[],
  clinicLinks: NavigationLinkConfig[],
  settingsLinks: NavigationLinkConfig[]
): Route[] {
  const hrefs: Route[] = [];

  for (const link of [...patientLinks, ...clinicLinks, ...settingsLinks]) {
    if (link.href) {
      hrefs.push(link.href);
    }
  }

  return hrefs.slice(0, 9);
}

interface NavigationLinkChild {
  icon: Icon;
  labelKey: string;
  href: Route;
  permission?: PermissionRequirement;
}

export interface NavigationLinkConfig {
  icon: Icon;
  labelKey: string;
  href?: Route;
  permission?: PermissionRequirement;
  children?: NavigationLinkChild[];
}

function getLinkKey(link: NavigationLinkConfig) {
  if (link.children?.length) {
    return link.labelKey;
  }

  return link.href ?? link.labelKey;
}

function isNavigationGroupActiveForPath(
  pathname: string,
  link: NavigationLinkConfig
): boolean {
  if (!link.children?.length) {
    return false;
  }

  const parentActive = link.href ? isPathActive(pathname, link.href) : false;
  const childActive = link.children.some((child) =>
    isPathActive(pathname, child.href)
  );

  return parentActive || childActive;
}

function findActiveGroupKey(
  pathname: string,
  allLinks: NavigationLinkConfig[]
): string | null {
  for (const link of allLinks) {
    if (!link.children?.length) continue;
    if (isNavigationGroupActiveForPath(pathname, link)) {
      return getLinkKey(link);
    }
  }

  return null;
}

function canAccessNavigationItem(
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean,
  permission: PermissionRequirement | undefined
): boolean {
  if (!permission) {
    return true;
  }

  return isPermissionsReady && canAccess(data, permission);
}

function filterNavigationLinksByPermission(
  links: NavigationLinkConfig[],
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean
): NavigationLinkConfig[] {
  return links.flatMap((link) => {
    const filteredChildren = link.children?.filter((child) =>
      canAccessNavigationItem(data, isPermissionsReady, child.permission)
    );
    const canAccessLink = canAccessNavigationItem(
      data,
      isPermissionsReady,
      link.permission
    );

    if (
      !canAccessLink &&
      (!filteredChildren || filteredChildren.length === 0)
    ) {
      return [];
    }

    return [
      {
        ...link,
        href: canAccessLink ? link.href : undefined,
        children: filteredChildren?.length ? filteredChildren : undefined
      }
    ];
  });
}

export type NavigationLinksHook = ReturnType<typeof useNavigationLinks>;

export interface NavigationLinksPropsHook {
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

          return isNavigationGroupActiveForPath(currentPathname, link);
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
