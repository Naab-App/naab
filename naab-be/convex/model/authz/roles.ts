import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import {
  SYSTEM_ROLE_NAMES,
  type PermissionString,
  type SystemRole
} from '../../lib/rbac/constants';
import { listRolePermissionNames } from './rolePermissions';

type ReadCtx = QueryCtx | MutationCtx;

const SYSTEM_ROLE_ORDER = new Map<SystemRole, number>(
  SYSTEM_ROLE_NAMES.map((name, index) => [name, index])
);

export type RoleWithPermissions = Doc<'roles'> & {
  permissions: PermissionString[];
};

function compareRolesForDisplay(a: Doc<'roles'>, b: Doc<'roles'>): number {
  if (a.isSystem && b.isSystem) {
    return (
      (SYSTEM_ROLE_ORDER.get(a.name as SystemRole) ?? Number.MAX_SAFE_INTEGER) -
      (SYSTEM_ROLE_ORDER.get(b.name as SystemRole) ?? Number.MAX_SAFE_INTEGER)
    );
  }
  if (a.isSystem) {
    return -1;
  }
  if (b.isSystem) {
    return 1;
  }
  return a.name.localeCompare(b.name);
}

export async function listRolesWithPermissionsForClinic(
  ctx: QueryCtx,
  clinicId: Id<'clinics'>
): Promise<RoleWithPermissions[]> {
  const [systemRoles, clinicRoles] = await Promise.all([
    ctx.db
      .query('roles')
      .withIndex('by_clinic', (q) => q.eq('clinicId', null))
      .collect(),
    ctx.db
      .query('roles')
      .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
      .collect()
  ]);

  const hydrated = await Promise.all(
    [...systemRoles, ...clinicRoles].map(async (role) => ({
      ...role,
      permissions: await listRolePermissionNames(ctx, role._id)
    }))
  );

  return hydrated.sort(compareRolesForDisplay);
}

export async function getSystemRoleIdByName(
  ctx: ReadCtx,
  roleName: string
): Promise<Id<'roles'>> {
  const role = await ctx.db
    .query('roles')
    .withIndex('by_name_and_clinic', (q) =>
      q.eq('name', roleName).eq('clinicId', null)
    )
    .unique();

  if (!role) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return role._id;
}





export async function loadRoleForClinic(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  roleId: Id<'roles'>
): Promise<Doc<'roles'>> {
  const role = await ctx.db.get(roleId);
  if (!role) {
    throw new AppError(ERROR_CODES.ROLE_NOT_FOUND);
  }

  if (role.clinicId !== null && role.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.ROLE_DOES_NOT_BELONG_TO_CLINIC);
  }

  return role;
}
