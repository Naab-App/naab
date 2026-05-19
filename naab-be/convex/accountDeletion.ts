import { v } from "convex/values";
import { authedQuery, type AuthedQueryCtx } from "./functions";
import { findDentistByMember } from "./model/authz/dentist";
import { isActiveMember } from "./model/authz/membership";
import { formatUserDisplayName } from "./model/users";
import type { Id } from "./_generated/dataModel";

async function listOwnedClinicsByCurrentUser(ctx: AuthedQueryCtx) {
  const clinics = await ctx.db
    .query("clinics")
    .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
    .collect();

  return clinics.sort((left, right) => left.name.localeCompare(right.name));
}

export const getEligibleOwners = authedQuery({
  args: {},
  handler: async (ctx) => {
    const clinics = await listOwnedClinicsByCurrentUser(ctx);
    const owners: Array<{
      id: Id<"clinicMembers">;
      userId: Id<"users">;
      name: string;
      email: string;
      image: string | null;
      color: string | null;
      organizationId: Id<"clinics">;
      organizationName: string;
      role: string;
    }> = [];

    for (const clinic of clinics) {
      const memberships = await ctx.db
        .query("clinicMembers")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinic._id))
        .collect();

      for (const membership of memberships) {
        if (!isActiveMember(membership) || membership.userId === ctx.userId) {
          continue;
        }

        const [user, role, dentist] = await Promise.all([
          ctx.db.get(membership.userId),
          ctx.db.get(membership.roleId),
          findDentistByMember(ctx, membership._id),
        ]);

        owners.push({
          id: membership._id,
          userId: membership.userId,
          name: formatUserDisplayName(user),
          email: user?.email ?? "",
          image: user?.image ?? null,
          color: dentist?.color ?? null,
          organizationId: clinic._id,
          organizationName: clinic.name,
          role: role?.name ?? "member",
        });
      }
    }

    return { owners };
  },
});

