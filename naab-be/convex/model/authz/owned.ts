import type { Id } from '../../_generated/dataModel';
import { AppError, ERROR_CODES, type ErrorCode } from '../../lib/errors';
import { RBAC } from '../../lib/rbac/constants';
import { canAccessOwnedDentistResource } from './dentist';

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
    const target = requestedDentistId ?? ctx.dentistId;
    if (!target) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
    return target;
  }

  const ownDentistId = ctx.dentistId;
  const canCreateOwn =
    ownDentistId !== null && ctx.permissions.has(ownCreatePermission);
  const canCreateOther = ctx.permissions.has(otherCreatePermission);

  if (requestedDentistId !== undefined) {
    if (requestedDentistId === ownDentistId && canCreateOwn) {
      return ownDentistId;
    }
    if (canCreateOther) {
      return requestedDentistId;
    }
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  if (canCreateOwn && ownDentistId !== null) {
    return ownDentistId;
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}

export function requireDentistScopedAccess(
  ctx: ScopedCtx,
  resourceDentistId: Id<'dentists'>,
  ownPermission: string,
  otherPermission: string
): void {
  if (
    !canAccessOwnedDentistResource(
      ctx,
      resourceDentistId,
      ownPermission,
      otherPermission
    )
  ) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

export function requireDentistScopedReadAccess(
  ctx: ScopedCtx,
  resourceDentistId: Id<'dentists'>,
  ownPermission: string,
  otherPermission: string,
  notFoundCode: ErrorCode
): void {
  if (
    canAccessOwnedDentistResource(
      ctx,
      resourceDentistId,
      ownPermission,
      otherPermission
    )
  ) {
    return;
  }

  if (ctx.dentistId !== null && ctx.permissions.has(ownPermission)) {
    throw new AppError(notFoundCode);
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}
