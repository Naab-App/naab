import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_CATALOG,
  SYSTEM_ROLE_NAMES
} from '../../lib/rbac/catalog';
import { type SystemRole } from '../../lib/rbac/constants';
import { replaceRolePermissions } from './rolePermissions';

type WriteCtx = MutationCtx;

async function upsertPermission(
  ctx: WriteCtx,
  permission: (typeof PERMISSION_CATALOG)[number]
): Promise<void> {
  const existing = await ctx.db
    .query('permissions')
    .withIndex('by_name', (q) => q.eq('name', permission.name))
    .unique();

  if (existing) {
    await ctx.db.patch(existing._id, {
      resource: permission.resource,
      action: permission.action
    });
    return;
  }

  await ctx.db.insert('permissions', permission);
}

async function upsertSystemRole(
  ctx: WriteCtx,
  roleName: SystemRole
): Promise<Id<'roles'>> {
  const existing = await ctx.db
    .query('roles')
    .withIndex('by_name_and_clinic', (q) =>
      q.eq('name', roleName).eq('clinicId', null)
    )
    .unique();

  if (existing) {
    await ctx.db.patch(existing._id, {
      clinicId: null,
      isSystem: true
    });
    return existing._id;
  }

  return await ctx.db.insert('roles', {
    name: roleName,
    clinicId: null,
    isSystem: true
  });
}

export async function ensureRbacSeeded(ctx: WriteCtx): Promise<void> {
  for (const permission of PERMISSION_CATALOG) {
    await upsertPermission(ctx, permission);
  }

  const systemRoleIds = new Map<SystemRole, Id<'roles'>>();
  for (const roleName of SYSTEM_ROLE_NAMES) {
    systemRoleIds.set(roleName, await upsertSystemRole(ctx, roleName));
  }

  for (const roleName of SYSTEM_ROLE_NAMES) {
    const roleId = systemRoleIds.get(roleName);
    if (!roleId) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    await replaceRolePermissions(ctx, roleId, DEFAULT_ROLE_PERMISSIONS[roleName]);
  }
}
