import type { MyPermissionsResponse } from '@/api/permissions/types';
import type { Permission } from '@/constants/core/permissions';
import {
  type Route,
  getRouteConfig,
  getRouteConfigForPathname
} from '@/constants/core/route-config';

const OWNER_WILDCARD = '*';

export function hasPermission(
  permissionsData: MyPermissionsResponse | null | undefined,
  permission: Permission
): boolean {
  if (!permissionsData) {
    return false;
  }

  if (permissionsData.isOwner) {
    return true;
  }

  const permissions = permissionsData.permissions;
  if (!Array.isArray(permissions)) {
    return false;
  }

  return (
    permissions.includes(permission) ||
    (permissions as string[]).includes(OWNER_WILDCARD)
  );
}

export function hasAnyPermission(
  permissionsData: MyPermissionsResponse | null | undefined,
  permissions: Permission[]
): boolean {
  return permissions.some((permission) =>
    hasPermission(permissionsData, permission)
  );
}

export function hasAllPermission(
  permissionsData: MyPermissionsResponse | null | undefined,
  permissions: Permission[]
): boolean {
  return permissions.every((permission) =>
    hasPermission(permissionsData, permission)
  );
}

export const hasAllPermissions = hasAllPermission;

export function canAccessRoute(
  routePath: Route,
  permissionsData: MyPermissionsResponse | null
): boolean {
  const routeConfig = getRouteConfig(routePath);
  if (routeConfig.type === 'superAdmin') {
    return true;
  }
  if (routeConfig.type !== 'protected') {
    return true;
  }

  const requiredPermission = routeConfig.permission;
  const anyPermissions = routeConfig.anyOf ?? [];
  if (!requiredPermission && !anyPermissions.length) {
    return true;
  }

  const hasRequiredPermission = Boolean(
    requiredPermission && hasPermission(permissionsData, requiredPermission)
  );
  const hasAnyRoutePermission =
    anyPermissions.length > 0 &&
    hasAnyPermission(permissionsData, anyPermissions);

  return hasRequiredPermission || hasAnyRoutePermission;
}

export function canAccessPathname(
  pathname: string,
  permissionsData: MyPermissionsResponse | null
): boolean {
  const routeConfig = getRouteConfigForPathname(pathname);
  if (routeConfig.type === 'superAdmin') {
    return true;
  }
  if (routeConfig.type !== 'protected') {
    return true;
  }

  const requiredPermission = routeConfig.permission;
  const anyPermissions = routeConfig.anyOf ?? [];
  if (!requiredPermission && !anyPermissions.length) {
    return true;
  }

  const hasRequiredPermission = Boolean(
    requiredPermission && hasPermission(permissionsData, requiredPermission)
  );
  const hasAnyRoutePermission =
    anyPermissions.length > 0 &&
    hasAnyPermission(permissionsData, anyPermissions);

  return hasRequiredPermission || hasAnyRoutePermission;
}
