import { v } from 'convex/values';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { PERMISSIONS, SYSTEM_ROLES } from './lib/rbac/constants';
import { loadClinicMemberById } from './model/authz/membership';
import { getPermissionByName } from './model/authz/permissionCatalog';
import { listRolePermissionNames } from './model/authz/rolePermissions';

async function listMemberOverrides(
  ctx: Parameters<typeof getPermissionByName>[0],
  memberId: Parameters<typeof loadClinicMemberById>[2]
) {
  return await ctx.db
    .query('memberPermissionOverrides')
    .withIndex('by_member', (q) => q.eq('memberId', memberId))
    .collect();
}

function isDefined<T>(value: T | null): value is T {
  return value !== null;
}

async function buildGroupedPermissions(ctx: Parameters<typeof getPermissionByName>[0]) {
  const permissions = await ctx.db.query('permissions').collect();
  const grouped = new Map<
    string,
    {
      resource: string;
      permissions: {
        id: string;
        name: string;
        description: string | null;
        resource: string;
        action: string;
        createdAt: string;
      }[];
    }
  >();

  for (const permission of permissions) {
    const existingGroup = grouped.get(permission.resource);
    const permissionItem = {
      id: permission._id,
      name: permission.name,
      description: permission.description ?? null,
      resource: permission.resource,
      action: permission.action,
      createdAt: new Date(permission._creationTime).toISOString()
    };

    if (existingGroup) {
      existingGroup.permissions.push(permissionItem);
      continue;
    }

    grouped.set(permission.resource, {
      resource: permission.resource,
      permissions: [permissionItem]
    });
  }

  return [...grouped.values()]
    .sort((left, right) => left.resource.localeCompare(right.resource))
    .map((group) => ({
      ...group,
      permissions: group.permissions.sort((left, right) => {
        const actionCompare = left.action.localeCompare(right.action);
        if (actionCompare !== 0) {
          return actionCompare;
        }

        return left.name.localeCompare(right.name);
      })
    }));
}

async function buildMemberPermissionsResponse(
  ctx: Parameters<typeof getPermissionByName>[0],
  clinicId: Parameters<typeof loadClinicMemberById>[1],
  memberId: Parameters<typeof loadClinicMemberById>[2]
) {
  const member = await loadClinicMemberById(ctx, clinicId, memberId);
  if (!member) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const [role, rolePermissions, overrides] = await Promise.all([
    ctx.db.get(member.roleId),
    listRolePermissionNames(ctx, member.roleId),
    listMemberOverrides(ctx, member._id)
  ]);

  const effectivePermissions = new Set<string>(rolePermissions);
  const overrideDetails = await Promise.all(
    overrides.map(async (override) => {
      const permission = await ctx.db.get(override.permissionId);
      if (!permission) {
        return null;
      }

      if (override.effect === 'grant') {
        effectivePermissions.add(permission.name);
      } else {
        effectivePermissions.delete(permission.name);
      }

      return {
        id: override._id,
        permissionId: permission._id,
        permissionName: permission.name,
        effect: override.effect
      };
    })
  );
  const hydratedOverrides = overrideDetails
    .filter(isDefined)
    .sort((left, right) => {
      const nameCompare = left.permissionName.localeCompare(
        right.permissionName
      );
      if (nameCompare !== 0) {
        return nameCompare;
      }

      return left.effect.localeCompare(right.effect);
    });

  return {
    memberId: member._id,
    role: role?.name ?? SYSTEM_ROLES.PATIENT,
    hasCustomPermissions: hydratedOverrides.length > 0,
    permissions: [...effectivePermissions].sort(),
    rolePermissions: [...rolePermissions].sort(),
    overrides: hydratedOverrides
  };
}

export const getGrouped = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);

    return {
      groups: await buildGroupedPermissions(ctx)
    };
  }
});

export const getMember = clinicQuery({
  args: {
    memberId: v.id('clinicMembers')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);

    return await buildMemberPermissionsResponse(
      ctx,
      ctx.clinicId,
      args.memberId
    );
  }
});

export const setMember = clinicMutation({
  args: {
    memberId: v.id('clinicMembers'),
    permissionNames: v.array(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const role = await ctx.db.get(member.roleId);
    if (role?.name === SYSTEM_ROLES.OWNER) {
      throw new AppError(ERROR_CODES.OWNER_ROLE_LOCKED);
    }

    const desiredPermissionNames = [...new Set(args.permissionNames)];
    const desiredPermissions = await Promise.all(
      desiredPermissionNames.map(async (permissionName) => {
        const permission = await getPermissionByName(ctx, permissionName);
        if (!permission) {
          throw new AppError(ERROR_CODES.PERMISSION_NOT_FOUND);
        }

        return permission;
      })
    );

    const baselinePermissions = new Set<string>(
      await listRolePermissionNames(ctx, member.roleId)
    );
    const desiredPermissionNameSet = new Set(
      desiredPermissions.map((permission) => permission.name)
    );

    const existingOverrides = await listMemberOverrides(ctx, member._id);
    for (const override of existingOverrides) {
      await ctx.db.delete(override._id);
    }

    for (const permission of desiredPermissions) {
      if (!baselinePermissions.has(permission.name)) {
        await ctx.db.insert('memberPermissionOverrides', {
          memberId: member._id,
          permissionId: permission._id,
          effect: 'grant'
        });
      }
    }

    for (const baselinePermissionName of baselinePermissions) {
      if (desiredPermissionNameSet.has(baselinePermissionName)) {
        continue;
      }

      const permission = await getPermissionByName(ctx, baselinePermissionName);
      if (!permission) {
        throw new AppError(ERROR_CODES.PERMISSION_NOT_FOUND);
      }

      await ctx.db.insert('memberPermissionOverrides', {
        memberId: member._id,
        permissionId: permission._id,
        effect: 'revoke'
      });
    }

    return await buildMemberPermissionsResponse(ctx, ctx.clinicId, member._id);
  }
});

export const upsertOverride = clinicMutation({
  args: {
    memberId: v.id('clinicMembers'),
    permissionName: v.string(),
    effect: v.union(v.literal('grant'), v.literal('revoke'))
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const permission = await getPermissionByName(ctx, args.permissionName);
    if (!permission) {
      throw new AppError(ERROR_CODES.PERMISSION_NOT_FOUND);
    }

    const existing = await ctx.db
      .query('memberPermissionOverrides')
      .withIndex('by_member_and_permission', (q) =>
        q.eq('memberId', member._id).eq('permissionId', permission._id)
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { effect: args.effect });
      return { overrideId: existing._id };
    }

    const overrideId = await ctx.db.insert('memberPermissionOverrides', {
      memberId: member._id,
      permissionId: permission._id,
      effect: args.effect
    });

    return { overrideId };
  }
});

export const removeOverride = clinicMutation({
  args: {
    memberId: v.id('clinicMembers'),
    permissionName: v.string()
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const permission = await getPermissionByName(ctx, args.permissionName);
    if (!permission) {
      throw new AppError(ERROR_CODES.PERMISSION_NOT_FOUND);
    }

    const override = await ctx.db
      .query('memberPermissionOverrides')
      .withIndex('by_member_and_permission', (q) =>
        q.eq('memberId', member._id).eq('permissionId', permission._id)
      )
      .unique();

    if (override) {
      await ctx.db.delete(override._id);
    }

    return { removed: !!override };
  }
});

export const resetMember = clinicMutation({
  args: {
    memberId: v.id('clinicMembers')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);
    const member = await loadClinicMemberById(ctx, ctx.clinicId, args.memberId);
    if (!member) {
      throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }

    const overrides = await listMemberOverrides(ctx, member._id);
    for (const override of overrides) {
      await ctx.db.delete(override._id);
    }

    return await buildMemberPermissionsResponse(ctx, ctx.clinicId, member._id);
  }
});
