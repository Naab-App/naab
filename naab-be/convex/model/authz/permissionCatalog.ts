import type { Doc } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { isDefined } from '../../lib/listing';
import { AppError, ERROR_CODES } from '../../lib/errors';

type ReadCtx = QueryCtx | MutationCtx;

export async function getPermissionByName(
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
  permissionNames: readonly string[]
): Promise<Doc<'permissions'>[]> {
  const uniqueNames = [...new Set(permissionNames)];
  const permissions = await Promise.all(
    uniqueNames.map((permissionName) =>
      getPermissionByName(ctx, permissionName)
    )
  );
  const missing = uniqueNames.filter((_, index) => !permissions[index]);

  if (missing.length > 0) {
    throw new AppError(ERROR_CODES.UNKNOWN_PERMISSION);
  }

  return permissions.filter(isDefined);
}
