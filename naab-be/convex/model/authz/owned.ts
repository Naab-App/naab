import type { Id } from '../../_generated/dataModel';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { RBAC } from '../../lib/rbac/constants';

type ScopedCtx = {
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
};

export function resolveOwnedDentistTarget(
  ctx: ScopedCtx,
  requestedDentistId: Id<'dentists'> | undefined,
  ownCreatePermission: string,
  otherCreatePermission: string
): Id<'dentists'> {
  if (ctx.permissions.has(RBAC.OWNER_WILDCARD)) {
    if (requestedDentistId !== undefined) {
      return requestedDentistId;
    }

    if (ctx.dentistId) {
      return ctx.dentistId;
    }

    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  if (
    requestedDentistId !== undefined &&
    requestedDentistId !== ctx.dentistId
  ) {
    if (!ctx.permissions.has(otherCreatePermission)) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    return requestedDentistId;
  }

  if (ctx.dentistId && ctx.permissions.has(ownCreatePermission)) {
    return ctx.dentistId;
  }

  if (requestedDentistId && ctx.permissions.has(otherCreatePermission)) {
    return requestedDentistId;
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}

export function requireDentistScopedAccess(
  ctx: ScopedCtx,
  resourceDentistId: Id<'dentists'>,
  ownPermission: string,
  otherPermission: string
): void {
  if (ctx.permissions.has(RBAC.OWNER_WILDCARD) || ctx.permissions.has(otherPermission)) {
    return;
  }

  if (
    ctx.dentistId !== null &&
    ctx.dentistId === resourceDentistId &&
    ctx.permissions.has(ownPermission)
  ) {
    return;
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}
