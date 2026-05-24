import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import type { PermissionString } from '../../lib/rbac/constants';
import { isDefined } from '../../lib/listing';
import { getPermissionsByNames } from './permissionCatalog';

export async function listRolePermissionNames(
  ctx: QueryCtx | MutationCtx,
  roleId: Id<'roles'>
): Promise<PermissionString[]> {
  const links = await ctx.db
    .query('rolePermissions')
    .withIndex('by_role', (q) => q.eq('roleId', roleId))
    .collect();

  const permissions = await Promise.all(
    links.map((link) => ctx.db.get(link.permissionId))
  );

  return [
    ...new Set(
      permissions.filter(isDefined).map((permission) => permission.name)
    )
  ].sort() as PermissionString[];
}

export async function replaceRolePermissions(
  ctx: MutationCtx,
  roleId: Id<'roles'>,
  permissionNames: readonly string[]
): Promise<void> {
  const [permissions, existing] = await Promise.all([
    getPermissionsByNames(ctx, permissionNames),
    ctx.db
      .query('rolePermissions')
      .withIndex('by_role', (q) => q.eq('roleId', roleId))
      .collect()
  ]);

  for (const link of existing) {
    await ctx.db.delete(link._id);
  }
  for (const permission of permissions) {
    await ctx.db.insert('rolePermissions', {
      roleId,
      permissionId: permission._id
    });
  }
}
