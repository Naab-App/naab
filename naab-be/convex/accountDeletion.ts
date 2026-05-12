import { v } from "convex/values";
import {
  authedMutation,
  authedQuery,
  type AuthedMutationCtx,
  type AuthedQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { findDentistByMember } from "./model/authz/dentist";
import { isActiveMember } from "./model/authz/membership";
import { transferClinicOwnership } from "./model/clinicOwnership";
import { formatUserDisplayName } from "./model/users";
import type { Id } from "./_generated/dataModel";

async function listOwnedClinicsByCurrentUser(
  ctx: AuthedQueryCtx | AuthedMutationCtx,
) {
  const clinics = await ctx.db
    .query("clinics")
    .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
    .collect();

  return clinics.sort((left, right) => left.name.localeCompare(right.name));
}

export const getOwnedClinics = authedQuery({
  args: {},
  handler: async (ctx) => {
    const clinics = await listOwnedClinicsByCurrentUser(ctx);

    return {
      clinics: clinics.map((clinic) => ({
        id: clinic._id,
        name: clinic.name,
        slug: clinic.slug,
      })),
      isOwner: clinics.length > 0,
    };
  },
});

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

export const initiate = authedMutation({
  args: {
    confirmEmail: v.string(),
    newOwnerId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const confirmEmail = args.confirmEmail.trim().toLowerCase();
    const currentEmail = ctx.currentUser.email?.trim().toLowerCase() ?? "";

    if (!confirmEmail || confirmEmail !== currentEmail) {
      throw new AppError(ERROR_CODES.CONFIRM_EMAIL_MISMATCH);
    }

    const ownedClinics = await listOwnedClinicsByCurrentUser(ctx);

    if (ownedClinics.length === 0) {
      return {
        success: true as const,
        message: "Account deletion initiated successfully.",
        clinicsDeleted: false,
        ownershipTransferred: false,
      };
    }

    if (!args.newOwnerId) {
      throw new AppError(ERROR_CODES.CANNOT_LEAVE_AS_OWNER);
    }

    for (const clinic of ownedClinics) {
      await transferClinicOwnership(ctx, {
        clinicId: clinic._id,
        currentOwnerId: ctx.userId,
        newOwnerId: args.newOwnerId,
      });
    }

    return {
      success: true as const,
      message: "Ownership transferred successfully.",
      clinicsDeleted: false,
      ownershipTransferred: true,
    };
  },
});
