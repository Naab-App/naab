import type { Permission } from '@/constants/core/permissions';

interface PermissionData {
  permissions?: readonly string[];
  isOwner?: boolean;
}

const OWNER_PERMISSION = '*';

function resolvePermissions(data: PermissionData | null | undefined) {
  return new Set(data?.permissions ?? []);
}

export function hasPermission(
  data: PermissionData | null | undefined,
  permission: Permission
): boolean {
  if (!data) {
    return false;
  }
  if (data.isOwner) {
    return true;
  }

  const permissions = resolvePermissions(data);

  return permissions.has(OWNER_PERMISSION) || permissions.has(permission);
}

export function hasAnyPermission(
  data: PermissionData | null | undefined,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) => hasPermission(data, permission));
}

export function hasAllPermission(
  data: PermissionData | null | undefined,
  permissions: readonly Permission[]
): boolean {
  return permissions.every((permission) => hasPermission(data, permission));
}
