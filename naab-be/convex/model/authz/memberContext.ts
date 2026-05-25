import type { QueryCtx, MutationCtx } from "../../_generated/server";
import type { Id } from "../../_generated/dataModel";
import { RBAC, SYSTEM_ROLES } from "../../lib/rbac/constants";
import { findDentistByMember } from "./dentist";
import { isActiveMember, loadMember } from "./membership";
import { listRolePermissionNames } from "./rolePermissions";

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;

async function listMemberOverrides(
  ctx: ReadCtx,
  memberId: Id<"clinicMembers">,
): Promise<{ name: string; effect: "grant" | "revoke" }[]> {
  const overrides = await ctx.db
    .query("memberPermissionOverrides")
    .withIndex("by_member", (q) => q.eq("memberId", memberId))
    .collect();

  const hydrated = await Promise.all(
    overrides.map(async (override) => {
      const permission = await ctx.db.get(override.permissionId);
      if (!permission) {
        return null;
      }

      return { name: permission.name, effect: override.effect };
    }),
  );

  return hydrated.filter(
    (entry): entry is { name: string; effect: "grant" | "revoke" } =>
      entry !== null,
  );
}

export interface LoadedMemberContext {
  memberId: Id<"clinicMembers">;
  roleId: Id<"roles">;
  roleName: string;
  isOwner: boolean;
  permissions: ReadonlySet<string>;
  dentistId: Id<"dentists"> | null;
  dentistColor: string | null;
  commissionRate: number | null;
}

export async function loadMemberContext(
  ctx: ReadCtx,
  userId: Id<"users">,
  clinicId: Id<"clinics">,
): Promise<LoadedMemberContext | null> {
  const member = await loadMember(ctx, userId, clinicId);
  if (!member || !isActiveMember(member)) {
    return null;
  }

  const [role, dentist] = await Promise.all([
    ctx.db.get(member.roleId),
    findDentistByMember(ctx, member._id),
  ]);
  const roleName = role?.name ?? SYSTEM_ROLES.PATIENT;
  const isOwner = roleName === SYSTEM_ROLES.OWNER;
  let permissions: Set<string>;

  if (isOwner) {
    permissions = new Set<string>([RBAC.OWNER_WILDCARD]);
  } else {
    const rolePermissionNames = await listRolePermissionNames(
      ctx,
      member.roleId,
    );
    permissions = new Set<string>(rolePermissionNames);

    const overrides = await listMemberOverrides(ctx, member._id);
    for (const override of overrides) {
      if (override.effect === "grant") {
        permissions.add(override.name);
      } else {
        permissions.delete(override.name);
      }
    }
  }

  return {
    memberId: member._id,
    roleId: member.roleId,
    roleName,
    isOwner,
    permissions,
    dentistId: dentist?._id ?? null,
    dentistColor: dentist?.color ?? null,
    commissionRate: dentist?.commissionRate ?? null,
  };
}
