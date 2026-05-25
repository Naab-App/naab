import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import type { PermissionString } from '../../lib/rbac/constants';
import { getPermissionsByNames } from './permissionCatalog';

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;
type WriteCtx = MutationCtx;

export async function listRolePermissionNames(
  ctx: ReadCtx,
  roleId: Id<'roles'>
): Promise<PermissionString[]> {
  const rolePermissions = await ctx.db
    .query('rolePermissions')
    .withIndex('by_role', (q) => q.eq('roleId', roleId))
    .collect();

  const names = new Set<string>();
  for (const rolePermission of rolePermissions) {
    const permission = await ctx.db.get(rolePermission.permissionId);
    if (permission) {
      names.add(permission.name);
    }
  }

  return [...names].sort() as PermissionString[];
}

export async function replaceRolePermissions(
  ctx: WriteCtx,
  roleId: Id<'roles'>,
  permissionNames: readonly string[]
): Promise<void> {
  const permissions = await getPermissionsByNames(ctx, permissionNames);
  const desiredIds = new Set(permissions.map((permission) => permission._id));
  const existing = await ctx.db
    .query('rolePermissions')
    .withIndex('by_role', (q) => q.eq('roleId', roleId))
    .collect();

  const seen = new Set<Id<'permissions'>>();
  for (const rolePermission of existing) {
    const permissionId = rolePermission.permissionId;
    const shouldKeep = desiredIds.has(permissionId) && !seen.has(permissionId);

    if (!shouldKeep) {
      await ctx.db.delete(rolePermission._id);
      continue;
    }

    seen.add(permissionId);
  }

  for (const permission of permissions) {
    if (!seen.has(permission._id)) {
      await ctx.db.insert('rolePermissions', {
        roleId,
        permissionId: permission._id
      });
    }
  }
}
