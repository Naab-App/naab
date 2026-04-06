import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import { canAccessRoute } from '@/utils/core/permission-evaluator';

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

interface UseNavigationLinksOptions {
  sidebar: SidebarHook;
  patientLinks: NavigationLinkConfig[];
  clinicLinks: NavigationLinkConfig[];
  settingsLinks: NavigationLinkConfig[];
}

export const sidebarNavPathnameSyncRef = {
  isFirstPathnameEffect: true,
  prevPathname: ''
};

export function useSidebarNavPathnameSync(options: UseNavigationLinksOptions) {
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [
      ...options.patientLinks,
      ...options.clinicLinks,
      ...options.settingsLinks
    ],
    [options.patientLinks, options.clinicLinks, options.settingsLinks]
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

export function useNavigationLinks(options: UseNavigationLinksOptions) {
  const { t } = useTranslation();
  const { isPermissionsReady, permissionsData } = usePermissions();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [
      ...options.patientLinks,
      ...options.clinicLinks,
      ...options.settingsLinks
    ],
    [options.patientLinks, options.clinicLinks, options.settingsLinks]
  );
  const initialActiveGroupKey = useMemo(() => {
    if (!options.sidebar.isOpen) {
      return null;
    }

    return findActiveGroupKey(currentPathname, allConfigLinks);
  }, [options.sidebar.isOpen, currentPathname, allConfigLinks]);

  const isInitialRender = useRef(true);
  const prevSidebarOpen = useRef(options.sidebar.isOpen);

  const expandedKeys = useSidebarNavStore((state) => state.expandedKeys);
  const setExpandedKeysWithContext = useSidebarNavStore(
    (state) => state.setExpandedKeysWithContext
  );
  const resolvedExpandedKeys =
    sidebarNavPathnameSyncRef.isFirstPathnameEffect &&
    options.sidebar.isOpen &&
    expandedKeys.length === 0 &&
    initialActiveGroupKey
      ? [initialActiveGroupKey]
      : expandedKeys;

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;

      return;
    }
    const wasOpen = prevSidebarOpen.current;
    prevSidebarOpen.current = options.sidebar.isOpen;
    if (wasOpen && !options.sidebar.isOpen) {
      setExpandedKeysWithContext([], {
        mode: 'pathname',
        pathnameFromSidebar: false
      });
    }
    if (!wasOpen && options.sidebar.isOpen) {
      const activeKey = findActiveGroupKey(currentPathname, allConfigLinks);
      setExpandedKeysWithContext(activeKey ? [activeKey] : [], {
        mode: 'pathname',
        pathnameFromSidebar: false
      });
    }
  }, [
    options.sidebar.isOpen,
    currentPathname,
    allConfigLinks,
    setExpandedKeysWithContext
  ]);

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

  const filterLinks = useMemo(() => {
    if (!isPermissionsReady) {
      return { patient: [], clinic: [], settings: [] };
    }

    const hasRoutePermission = (href?: Route) => {
      if (!href) {
        return true;
      }

      return canAccessRoute(href, permissionsData);
    };

    const filterByPermission = (links: NavigationLinkConfig[]) =>
      links.reduce<NavigationLinkConfig[]>((filteredLinks, link) => {
        const hasParentPermission = hasRoutePermission(link.href);
        if (!link.children?.length) {
          if (hasParentPermission) {
            filteredLinks.push(link);
          }

          return filteredLinks;
        }
        const filteredChildren = link.children.filter((child) =>
          hasRoutePermission(child.href)
        );
        if (!hasParentPermission && filteredChildren.length === 0) {
          return filteredLinks;
        }
        filteredLinks.push({
          ...link,
          href: hasParentPermission ? link.href : undefined,
          children: filteredChildren
        });

        return filteredLinks;
      }, []);

    return {
      patient: filterByPermission(options.patientLinks),
      clinic: filterByPermission(options.clinicLinks),
      settings: filterByPermission(options.settingsLinks)
    };
  }, [
    isPermissionsReady,
    permissionsData,
    options.patientLinks,
    options.clinicLinks,
    options.settingsLinks
  ]);

  return {
    t,
    expandedKeys: resolvedExpandedKeys,
    handleToggleExpand,
    filterLinks,
    getLinkKey
  };
}

export { getLinkKey };
