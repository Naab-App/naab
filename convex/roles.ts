import { v } from 'convex/values';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { SYSTEM_ROLE_NAMES } from './lib/rbac/catalog';
import { PERMISSIONS, RBAC } from './lib/rbac/constants';
import {
  listRolePermissionNames,
  replaceRolePermissions
} from './model/authz/rolePermissions';
import { loadRoleForClinic } from './model/authz/roles';

function normalizeRoleName(name: string) {
  return name.trim();
}

export const listForClinic = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);
    const [systemRoles, clinicRoles] = await Promise.all([
      ctx.db
        .query('roles')
        .withIndex('by_clinic', (q) => q.eq('clinicId', null))
        .collect(),
      ctx.db
        .query('roles')
        .withIndex('by_clinic', (q) => q.eq('clinicId', ctx.clinicId))
        .collect()
    ]);

    const roles = [...systemRoles, ...clinicRoles];
    const hydrated = await Promise.all(
      roles.map(async (role) => ({
        ...role,
        permissions: await listRolePermissionNames(ctx, role._id)
      }))
    );

    return hydrated.sort((a, b) => {
      const aIndex = SYSTEM_ROLE_NAMES.indexOf(a.name as never);
      const bIndex = SYSTEM_ROLE_NAMES.indexOf(b.name as never);
      const aSystem = aIndex >= 0;
      const bSystem = bIndex >= 0;

      if (aSystem && bSystem) {
        return aIndex - bIndex;
      }
      if (aSystem) {
        return -1;
      }
      if (bSystem) {
        return 1;
      }
      return a.name.localeCompare(b.name);
    });
  }
});

export const createCustom = clinicMutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    permissionNames: v.optional(v.array(v.string()))
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_CREATE);
    const name = normalizeRoleName(args.name);
    if (
      name.length < RBAC.ROLE_NAME_MIN_LENGTH ||
      name.length > RBAC.ROLE_NAME_MAX_LENGTH
    ) {
      throw new AppError(ERROR_CODES.ROLE_NAME_LENGTH_INVALID);
    }

    if (
      args.description &&
      args.description.length > RBAC.ROLE_DESCRIPTION_MAX_LENGTH
    ) {
      throw new AppError(ERROR_CODES.ROLE_DESCRIPTION_TOO_LONG);
    }

    const [existingClinicRole, existingSystemRole] = await Promise.all([
      ctx.db
        .query('roles')
        .withIndex('by_name_and_clinic', (q) =>
          q.eq('name', name).eq('clinicId', ctx.clinicId)
        )
        .unique(),
      ctx.db
        .query('roles')
        .withIndex('by_name_and_clinic', (q) =>
          q.eq('name', name).eq('clinicId', null)
        )
        .unique()
    ]);

    if (existingClinicRole || existingSystemRole) {
      throw new AppError(ERROR_CODES.ROLE_NAME_TAKEN);
    }

    const roleId = await ctx.db.insert('roles', {
      name,
      description: args.description,
      clinicId: ctx.clinicId,
      isSystem: false
    });

    await replaceRolePermissions(ctx, roleId, args.permissionNames ?? []);

    return { roleId };
  }
});

export const updatePermissions = clinicMutation({
  args: {
    roleId: v.id('roles'),
    permissionNames: v.array(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);
    const role = await loadRoleForClinic(ctx, ctx.clinicId, args.roleId);
    if (role.isSystem) {
      throw new AppError(ERROR_CODES.SYSTEM_ROLE_LOCKED);
    }

    await replaceRolePermissions(ctx, role._id, args.permissionNames);

    return {
      roleId: role._id,
      permissions: await listRolePermissionNames(ctx, role._id)
    };
  }
});

const deleteRole = clinicMutation({
  args: {
    roleId: v.id('roles')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_DELETE);
    const role = await loadRoleForClinic(ctx, ctx.clinicId, args.roleId);
    if (role.isSystem) {
      throw new AppError(ERROR_CODES.SYSTEM_ROLE_LOCKED);
    }

    const members = await ctx.db
      .query('clinicMembers')
      .withIndex('by_clinic', (q) => q.eq('clinicId', ctx.clinicId))
      .collect();

    const assignedMembers = members.filter(
      (member) => member.deletedAt === undefined && member.roleId === role._id
    );
    if (assignedMembers.length > 0) {
      throw new AppError(ERROR_CODES.ROLE_ASSIGNED_TO_MEMBERS);
    }

    const rolePermissions = await ctx.db
      .query('rolePermissions')
      .withIndex('by_role', (q) => q.eq('roleId', role._id))
      .collect();

    for (const rolePermission of rolePermissions) {
      await ctx.db.delete(rolePermission._id);
    }

    await ctx.db.delete(role._id);

    return { roleId: role._id };
  }
});

export { deleteRole as delete };
