import { useCallback, useEffect, useMemo } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';

type Route = FileRouteTypes['fullPaths'];

export interface NavigationLinkChild {
  icon: Icon;
  labelKey: string;
  href: Route;
}

export interface NavigationLinkConfig {
  icon: Icon;
  labelKey: string;
  href?: Route;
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

export type NavigationLinksHook = ReturnType<typeof useNavigationLinks>;

interface NavigationLinksPropsHook {
  sidebar: SidebarHook;
  patientLinks: NavigationLinkConfig[];
  clinicLinks: NavigationLinkConfig[];
  settingsLinks: NavigationLinkConfig[];
}

export const sidebarNavPathnameSyncRef = {
  isFirstPathnameEffect: true,
  prevPathname: ''
};

export function useSidebarNavPathnameSync(props:NavigationLinksPropsHook) {
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [
      ...props.patientLinks,
      ...props.clinicLinks,
      ...props.settingsLinks
    ],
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

export function useNavigationLinks(props:NavigationLinksPropsHook) {
  const { t } = useTranslation();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [
      ...props.patientLinks,
      ...props.clinicLinks,
      ...props.settingsLinks
    ],
    [props.patientLinks, props.clinicLinks, props.settingsLinks]
  );
  const initialActiveGroupKey = useMemo(() => {
    if (!props.sidebar.isOpen) {
      return null;
    }

    return findActiveGroupKey(currentPathname, allConfigLinks);
  }, [props.sidebar.isOpen, currentPathname, allConfigLinks]);

  const expandedKeys = useSidebarNavStore((state) => state.expandedKeys);
  const setExpandedKeysWithContext = useSidebarNavStore(
    (state) => state.setExpandedKeysWithContext
  );
  const resolvedExpandedKeys =
    sidebarNavPathnameSyncRef.isFirstPathnameEffect &&
    props.sidebar.isOpen &&
    expandedKeys.length === 0 &&
    initialActiveGroupKey
      ? [initialActiveGroupKey]
      : expandedKeys;

  const handleToggleExpand = useCallback(
    (linkKey: string) => {
      setExpandedKeysWithContext(
        (prev) =>
          prev.includes(linkKey)
            ? prev.filter((key) => key !== linkKey)
            : [...prev, linkKey],
        { mode: 'toggle' }
      );
    },
    [setExpandedKeysWithContext]
  );

  const filterLinks = useMemo(
    () => ({
      patient: props.patientLinks,
      clinic: props.clinicLinks,
      settings: props.settingsLinks
    }),
    [props.patientLinks, props.clinicLinks, props.settingsLinks]
  );

  return {
    t,
    expandedKeys: resolvedExpandedKeys,
    handleToggleExpand,
    filterLinks,
    getLinkKey
  };
}

export { getLinkKey };
