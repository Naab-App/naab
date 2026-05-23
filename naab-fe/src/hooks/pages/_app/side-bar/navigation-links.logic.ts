import type { PermissionRequirement } from '@/@types/common/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import {
  type PermissionData,
  canAccess
} from '@/utils/core/permissions/permission-evaluator';

type Route = FileRouteTypes['fullPaths'];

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

export function getLinkKey(link: NavigationLinkConfig) {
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

export function findActiveGroupKey(
  pathname: string,
  allLinks: NavigationLinkConfig[]
): string | null {
  for (const link of allLinks) {
    if (!link.children?.length) {
      continue;
    }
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

export function filterNavigationLinksByPermission(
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

export function isNavigationGroupActiveForPathname(
  pathname: string,
  link: NavigationLinkConfig
): boolean {
  return isNavigationGroupActiveForPath(pathname, link);
}
