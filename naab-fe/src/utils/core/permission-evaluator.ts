import type {
  PermissionRequirement,
  RowPermissionRequirement
} from '@/@types/common/permissions';
import { PERMISSIONS, type Permission } from '@/constants/core/permissions';

export interface PermissionData {
  permissions?: readonly string[];
  isOwner?: boolean;
}

const OWNER_PERMISSION = '*';

function resolvePermissions(data: PermissionData | null | undefined) {
  return new Set(data?.permissions ?? []);
}

function hasImpliedPermission(
  permissions: ReadonlySet<string>,
  permission: Permission
): boolean {
  return (
    permission === PERMISSIONS.PATIENTS_READ &&
    permissions.has(PERMISSIONS.PATIENTS_READ_ALL)
  );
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

  return (
    permissions.has(OWNER_PERMISSION) ||
    permissions.has(permission) ||
    hasImpliedPermission(permissions, permission)
  );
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

export function canAccess(
  data: PermissionData | null | undefined,
  requirement: PermissionRequirement | null | undefined
): boolean {
  if (!requirement) {
    return true;
  }
  if ('permission' in requirement) {
    return hasPermission(data, requirement.permission);
  }
  if ('anyOf' in requirement) {
    return hasAnyPermission(data, requirement.anyOf);
  }
  if ('allOf' in requirement) {
    return hasAllPermission(data, requirement.allOf);
  }
  if ('satisfyAnyGroup' in requirement) {
    return requirement.satisfyAnyGroup.some((group) =>
      hasAllPermission(data, group)
    );
  }

  return true;
}

export function canAccessRow<TData>(
  data: PermissionData | null | undefined,
  row: TData,
  requirement: RowPermissionRequirement<TData> | null | undefined
): boolean {
  const resolvedRequirement =
    typeof requirement === 'function' ? requirement(row) : requirement;

  return canAccess(data, resolvedRequirement);
}
