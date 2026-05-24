import type {
  PermissionRequirement,
  RowPermissionRequirement
} from '@/@types/common/permissions';
import {
  hasAllPermissionValues,
  hasAnyPermissionValue,
  hasPermissionValue
} from '@naab/shared/rbac';
import type { Permission } from '@/constants/core/permissions';

export interface PermissionData {
  permissions?: readonly string[];
  isOwner?: boolean;
}

function evaluatePermissions(
  data: PermissionData | null | undefined,
  check: (permissions: ReadonlySet<string>) => boolean
): boolean {
  if (!data) {
    return false;
  }
  if (data.isOwner) {
    return true;
  }

  return check(new Set(data.permissions ?? []));
}

export function hasPermission(
  data: PermissionData | null | undefined,
  permission: Permission
): boolean {
  return evaluatePermissions(data, (permissions) =>
    hasPermissionValue(permissions, permission)
  );
}

export function hasAnyPermission(
  data: PermissionData | null | undefined,
  permissions: readonly Permission[]
): boolean {
  return evaluatePermissions(data, (permissionSet) =>
    hasAnyPermissionValue(permissionSet, permissions)
  );
}

export function hasAllPermission(
  data: PermissionData | null | undefined,
  permissions: readonly Permission[]
): boolean {
  return evaluatePermissions(data, (permissionSet) =>
    hasAllPermissionValues(permissionSet, permissions)
  );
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
