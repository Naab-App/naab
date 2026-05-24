import type { Doc } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES, type ErrorCode } from '../../lib/errors';

type ReadCtx = QueryCtx | MutationCtx;

async function getPermissionByName(
  ctx: ReadCtx,
  permissionName: string
): Promise<Doc<'permissions'> | null> {
  return await ctx.db
    .query('permissions')
    .withIndex('by_name', (q) => q.eq('name', permissionName))
    .unique();
}

export async function getPermissionsByNames(
  ctx: ReadCtx,
  permissionNames: readonly string[],
  notFoundCode: ErrorCode = ERROR_CODES.UNKNOWN_PERMISSION
): Promise<Doc<'permissions'>[]> {
  const uniqueNames = [...new Set(permissionNames)];
  const permissions = await Promise.all(
    uniqueNames.map((name) => getPermissionByName(ctx, name))
  );

  if (permissions.some((permission) => !permission)) {
    throw new AppError(notFoundCode);
  }

  return permissions as Doc<'permissions'>[];
}
