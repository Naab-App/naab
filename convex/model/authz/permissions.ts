import { AppError, ERROR_CODES } from '../../lib/errors';
import { PERMISSIONS, RBAC } from '../../lib/rbac/constants';

export function hasPermission(
  permissions: ReadonlySet<string>,
  permission: string
): boolean {
  if (permissions.has(RBAC.OWNER_WILDCARD) || permissions.has(permission)) {
    return true;
  }

  if (
    permission === PERMISSIONS.PATIENTS_READ &&
    permissions.has(PERMISSIONS.PATIENTS_READ_ALL)
  ) {
    return true;
  }

  return false;
}

export function hasAnyPermission(
  permissions: ReadonlySet<string>,
  requiredPermissions: readonly string[]
): boolean {
  return requiredPermissions.some((permission) =>
    hasPermission(permissions, permission)
  );
}

export function hasAllPermissions(
  permissions: ReadonlySet<string>,
  requiredPermissions: readonly string[]
): boolean {
  return requiredPermissions.every((permission) =>
    hasPermission(permissions, permission)
  );
}

export function requirePermission(
  permissions: ReadonlySet<string>,
  permission: string
): void {
  if (!hasPermission(permissions, permission)) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}
