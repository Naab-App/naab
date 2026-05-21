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

  const hasAnyReadScope =
    ctx.permissions.has(RBAC.OWNER_WILDCARD) ||
    ctx.permissions.has(otherPermission) ||
    (ctx.dentistId !== null && ctx.permissions.has(ownPermission));

  if (hasAnyReadScope) {
    throw new AppError(notFoundCode);
  }

  throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
}
