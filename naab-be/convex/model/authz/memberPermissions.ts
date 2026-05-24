import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { isDefined } from '../../lib/listing';
import { SYSTEM_ROLES } from '../../lib/rbac/constants';
import { loadClinicMemberById } from './membership';
import { getPermissionsByNames } from './permissionCatalog';
import { listRolePermissionNames } from './rolePermissions';

type ReadCtx = QueryCtx | MutationCtx;

type MemberOverrideDetail = {
  id: Id<'memberPermissionOverrides'>;
  permissionId: Id<'permissions'>;
  permissionName: string;
  effect: 'grant' | 'revoke';
};

function sortOverrides(items: MemberOverrideDetail[]) {
  return items.sort((left, right) => {
    const byName = left.permissionName.localeCompare(right.permissionName);
    return byName !== 0 ? byName : left.effect.localeCompare(right.effect);
  });
}

async function listOverrides(ctx: ReadCtx, memberId: Id<'clinicMembers'>) {
  return await ctx.db
    .query('memberPermissionOverrides')
    .withIndex('by_member', (q) => q.eq('memberId', memberId))
    .collect();
}

async function clearOverrides(ctx: MutationCtx, memberId: Id<'clinicMembers'>) {
  for (const override of await listOverrides(ctx, memberId)) {
    await ctx.db.delete(override._id);
  }
}

function toPermissionItem(permission: Doc<'permissions'>) {
  return {
    id: permission._id,
    name: permission.name,
    description: permission.description ?? null,
    resource: permission.resource,
    action: permission.action,
    createdAt: new Date(permission._creationTime).toISOString()
  };
}

export async function listGroupedPermissions(ctx: ReadCtx) {
  const grouped = new Map<string, ReturnType<typeof toPermissionItem>[]>();

  for (const permission of await ctx.db.query('permissions').collect()) {
    const items = grouped.get(permission.resource) ?? [];
    items.push(toPermissionItem(permission));
    grouped.set(permission.resource, items);
  }

  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([resource, permissions]) => ({
      resource,
      permissions: permissions.sort(
        (left, right) =>
          left.action.localeCompare(right.action) ||
          left.name.localeCompare(right.name)
      )
    }));
}

export async function getMemberPermissions(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  memberId: Id<'clinicMembers'>
) {
  const member = await loadClinicMemberById(ctx, clinicId, memberId);
  if (!member) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const [role, rolePermissions, overrides] = await Promise.all([
    ctx.db.get(member.roleId),
    listRolePermissionNames(ctx, member.roleId),
    listOverrides(ctx, member._id)
  ]);

  const effectivePermissions = new Set<string>(rolePermissions);
  const hydratedOverrides = sortOverrides(
    (
      await Promise.all(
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
      )
    ).filter(isDefined)
  );

  return {
    memberId: member._id,
    role: role?.name ?? SYSTEM_ROLES.PATIENT,
    hasCustomPermissions: hydratedOverrides.length > 0,
    permissions: [...effectivePermissions].sort(),
    rolePermissions: [...rolePermissions].sort(),
    overrides: hydratedOverrides
  };
}

export async function setMemberPermissions(
  ctx: MutationCtx,
  clinicId: Id<'clinics'>,
  memberId: Id<'clinicMembers'>,
  permissionNames: readonly string[]
) {
  const member = await loadClinicMemberById(ctx, clinicId, memberId);
  if (!member) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const role = await ctx.db.get(member.roleId);
  if (role?.name === SYSTEM_ROLES.OWNER) {
    throw new AppError(ERROR_CODES.OWNER_ROLE_LOCKED);
  }

  const desiredNames = [...new Set(permissionNames)];
  const baseline = new Set<string>(
    await listRolePermissionNames(ctx, member.roleId)
  );
  const desiredNameSet = new Set(desiredNames);
  const revokeNames = [...baseline].filter(
    (permissionName) => !desiredNameSet.has(permissionName)
  );
  const permissionByName = new Map(
    (
      await getPermissionsByNames(
        ctx,
        [...desiredNames, ...revokeNames],
        ERROR_CODES.PERMISSION_NOT_FOUND
      )
    ).map((permission) => [permission.name, permission])
  );

  await clearOverrides(ctx, member._id);

  for (const permissionName of desiredNames) {
    if (baseline.has(permissionName)) {
      continue;
    }

    const permission = permissionByName.get(permissionName)!;
    await ctx.db.insert('memberPermissionOverrides', {
      memberId: member._id,
      permissionId: permission._id,
      effect: 'grant'
    });
  }

  for (const permissionName of revokeNames) {
    const permission = permissionByName.get(permissionName)!;
    await ctx.db.insert('memberPermissionOverrides', {
      memberId: member._id,
      permissionId: permission._id,
      effect: 'revoke'
    });
  }

  return await getMemberPermissions(ctx, clinicId, member._id);
}
