import type { QueryCtx, MutationCtx } from "../../_generated/server";
import type { Id } from "../../_generated/dataModel";
import { RBAC, SYSTEM_ROLES } from "../../lib/rbac/constants";
import { findDentistByMember } from "./dentist";
import { isActiveMember, loadMember } from "./membership";
import { listRolePermissionNames } from "./rolePermissions";

type ReadCtx = QueryCtx | MutationCtx;

export interface LoadedMemberContext {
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
  const permissions = isOwner
    ? new Set<string>([RBAC.OWNER_WILDCARD])
    : new Set(await listRolePermissionNames(ctx, member.roleId));

  if (!isOwner) {
    const overrides = await ctx.db
      .query("memberPermissionOverrides")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect();
    for (const override of overrides) {
      const permission = await ctx.db.get(override.permissionId);
      if (!permission) continue;
      if (override.effect === "grant") {
        permissions.add(permission.name);
      } else {
        permissions.delete(permission.name);
      }
    }
  }

  return {
    roleName,
    isOwner,
    permissions,
    dentistId: dentist?._id ?? null,
    dentistColor: dentist?.color ?? null,
    commissionRate: dentist?.commissionRate ?? null,
  };
}
