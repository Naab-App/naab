import { hasPermissionValue } from '@naab/shared/rbac';
import { AppError, ERROR_CODES } from '../../lib/errors';

export function requirePermission(
  permissions: ReadonlySet<string>,
  permission: string
): void {
  if (!hasPermissionValue(permissions, permission)) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}
