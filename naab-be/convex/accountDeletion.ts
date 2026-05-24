import { authedQuery } from "./functions";
import { findDentistByMember } from "./model/authz/dentist";
import { isActiveMember } from "./model/authz/membership";
import { formatUserDisplayName } from "./model/users";

export const getEligibleOwners = authedQuery({
  args: {},
  handler: async (ctx) => {
    const clinics = (
      await ctx.db
        .query("clinics")
        .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
        .collect()
    ).sort((left, right) => left.name.localeCompare(right.name));

    const owners = [];

    for (const clinic of clinics) {
      const memberships = await ctx.db
        .query("clinicMembers")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinic._id))
        .collect();

      for (const membership of memberships) {
        if (
          membership.deletedAt !== undefined ||
          !isActiveMember(membership) ||
          membership.userId === ctx.userId
        ) {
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
