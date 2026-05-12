import {
  hasAllPermissionValues,
  hasAnyPermissionValue,
  hasPermissionValue
} from '@naab/shared/rbac';
import { AppError, ERROR_CODES } from '../../lib/errors';

export function hasPermission(
  permissions: ReadonlySet<string>,
  permission: string
): boolean {
  return hasPermissionValue(permissions, permission);
}

export function hasAnyPermission(
  permissions: ReadonlySet<string>,
  requiredPermissions: readonly string[]
): boolean {
  return hasAnyPermissionValue(permissions, requiredPermissions);
}

export function hasAllPermissions(
  permissions: ReadonlySet<string>,
  requiredPermissions: readonly string[]
): boolean {
  return hasAllPermissionValues(permissions, requiredPermissions);
}

export function requirePermission(
  permissions: ReadonlySet<string>,
  permission: string
): void {
  if (!hasPermission(permissions, permission)) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}
