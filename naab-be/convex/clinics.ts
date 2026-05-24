import { getAuthSessionId, retrieveAccount } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { GenericActionCtx, GenericDataModel } from "convex/server";
import type { Id } from "./_generated/dataModel";
import {
  authedMutation,
  authedQuery,
  clinicMutation,
  clinicQuery,
  type AuthedMutationCtx,
} from "./functions";
import { DEFAULT_CURRENCY } from "@naab/shared/currency";
import { AppError, ERROR_CODES } from "./lib/errors";
import { isDefined } from "./lib/listing";
import { assertConfiguredPublicAssetUrl } from "./lib/s3";
import { SYSTEM_ROLES } from "./lib/rbac/constants";
import {
  buildClinicSubscriptionInfo,
  DEFAULT_STARTER_TRIAL_PLAN,
} from "./lib/subscriptions";
import { ensureRbacSeeded } from "./model/authz/rbacSeed";
import { seedDefaultClinicCatalog } from "./model/clinicDefaults";
import { insertDefaultMainBranch } from "./model/branches";
import { grantClinicPlanTrialIfAvailable } from "./model/subscriptions";
import {
  getMemberStatus,
  isActiveMember,
  loadMember,
} from "./model/authz/membership";
import { getSystemRoleIdByName } from "./model/authz/roles";
import { findDentistByMember } from "./model/authz/dentist";
import { transferClinicOwnership } from "./model/clinicOwnership";
import { now } from "./model/clinical/common";
import {
  DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
  insertDefaultDentistForMember,
} from "./model/dentistProfile";
import { listActiveClinicBranches } from "./model/branches";
import { refreshStaffMemberSearchText } from "./model/staffSearch";
import { assertEmailVerified } from "./model/users";

function requirePassword(value: string): string {
  const password = value.trim();
  if (password.length === 0) {
    throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
  }

  return password;
}

async function verifyCurrentPassword(
  ctx: GenericActionCtx<GenericDataModel>,
  currentUser: { _id: Id<"users">; email?: string },
  password: string,
): Promise<void> {
  const email = currentUser.email?.trim().toLowerCase();
  if (!email) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  try {
    const result = await retrieveAccount(ctx, {
      provider: "password",
      account: {
        id: email,
        secret: requirePassword(password),
      },
    });

    if (result.user._id !== currentUser._id) {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }
}

export const create = authedMutation({
  args: {
    name: v.string(),
    slug: v.string(),
    logo: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertEmailVerified(ctx.currentUser);
    await ensureRbacSeeded(ctx);

    const existingClinic = await ctx.db
      .query("clinics")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (existingClinic) {
      throw new AppError(ERROR_CODES.CLINIC_SLUG_TAKEN);
    }

    const ownerRoleId = await getSystemRoleIdByName(ctx, SYSTEM_ROLES.OWNER);
    const now = Date.now();

    let logo: string | undefined;
    if (args.logo !== undefined) {
      const trimmed = args.logo.trim();
      if (trimmed.length > 0) {
        assertConfiguredPublicAssetUrl(trimmed);
        logo = trimmed;
      }
    }

    const clinicId = await ctx.db.insert("clinics", {
      name: args.name,
      slug: args.slug,
      logo,
      currency: DEFAULT_CURRENCY,
      ownerId: ctx.userId,
      nextInvoiceNumber: 1,
      createdAt: now,
      updatedAt: now,
    });

    const ownerMemberId = await ctx.db.insert("clinicMembers", {
      userId: ctx.userId,
      clinicId,
      roleId: ownerRoleId,
      status: "active",
      joinedAt: now,
    });
    await refreshStaffMemberSearchText(ctx, ownerMemberId);

    await insertDefaultDentistForMember(ctx, {
      memberId: ownerMemberId,
      commissionRate: DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
      at: now,
    });

    await insertDefaultMainBranch(ctx, {
      clinicId,
      clinicName: args.name,
      timestamp: now,
    });

    await seedDefaultClinicCatalog(ctx, {
      clinicId,
      timestamp: now,
    });

    await grantClinicPlanTrialIfAvailable(ctx, {
      clinicId,
      accountUserId: ctx.userId,
      plan: DEFAULT_STARTER_TRIAL_PLAN,
      source: "system_trial",
    });

    await ctx.db.patch(ctx.userId, { activeClinicId: clinicId });

    return {
      clinicId,
      activeClinic: {
        id: clinicId,
        name: args.name,
        slug: args.slug,
        logo: logo ?? null,
        role: SYSTEM_ROLES.OWNER,
        branchesCount: 1,
      },
    };
  },
});

export const listForSelection = authedQuery({
  args: {
    currentTimestamp: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const currentTimestamp = args.currentTimestamp ?? Date.now();
    const memberships = await ctx.db
      .query("clinicMembers")
      .withIndex("by_user", (q) => q.eq("userId", ctx.userId))
      .collect();

    const activeClinicId = ctx.currentUser.activeClinicId;
    const results = await Promise.all(
      memberships
        .filter((membership) => membership.deletedAt === undefined)
        .map(async (membership) => {
          const [clinic, role] = await Promise.all([
            ctx.db.get(membership.clinicId),
            ctx.db.get(membership.roleId),
          ]);

          if (!clinic) {
            return null;
          }

          const status = getMemberStatus(membership);
          const subscriptionInfo = await buildClinicSubscriptionInfo(
            ctx,
            clinic,
            currentTimestamp
          );
          return {
            id: clinic._id,
            memberId: membership._id,
            name: clinic.name,
            slug: clinic.slug,
            logo: clinic.logo ?? null,
            role: role?.name ?? null,
            status,

            isActive: status === "active" && activeClinicId === clinic._id,
            hasAccess: subscriptionInfo.hasAccess,
            isTrialExpired: subscriptionInfo.isTrialExpired,
          };
        }),
    );

    return results
      .filter(isDefined)
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const getActive = authedQuery({
  args: {},
  handler: async (ctx) => {
    const activeClinicId = ctx.currentUser.activeClinicId;
    if (!activeClinicId) {
      return null;
    }

    const [clinic, membership] = await Promise.all([
      ctx.db.get(activeClinicId),
      loadMember(ctx, ctx.userId, activeClinicId),
    ]);

    if (!clinic || !membership || !isActiveMember(membership)) {
      return null;
    }

    const [role, branches] = await Promise.all([
      ctx.db.get(membership.roleId),
      listActiveClinicBranches(ctx, clinic._id),
    ]);

    return {
      id: clinic._id,
      name: clinic.name,
      slug: clinic.slug,
      logo: clinic.logo ?? null,
      role: role?.name ?? null,
      branchesCount: branches.length,
    };
  },
});

async function patchActiveClinicSelection(
  ctx: AuthedMutationCtx,
  clinicId: Id<"clinics"> | undefined,
) {
  const sessionId = await getAuthSessionId(ctx);
  const session = sessionId ? await ctx.db.get(sessionId) : null;
  if (session?.impersonatedByUserId) {
    await ctx.db.patch(session._id, { impersonatedActiveClinicId: clinicId });

    return;
  }

  await ctx.db.patch(ctx.userId, { activeClinicId: clinicId });
}

export const setActive = authedMutation({
  args: {
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const membership = await loadMember(ctx, ctx.userId, args.clinicId);

    if (!membership || !isActiveMember(membership)) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    await patchActiveClinicSelection(ctx, args.clinicId);
    const [role, branches] = await Promise.all([
      ctx.db.get(membership.roleId),
      listActiveClinicBranches(ctx, clinic._id),
    ]);

    return {
      clinicId: args.clinicId,
      activeClinic: {
        id: clinic._id,
        name: clinic.name,
        slug: clinic.slug,
        logo: clinic.logo ?? null,
        role: role?.name ?? null,
        branchesCount: branches.length,
      },
    };
  },
});

export const clearActive = authedMutation({
  args: {},
  handler: async (ctx) => {
    await patchActiveClinicSelection(ctx, undefined);

    return { clinicId: null };
  },
});

export const get = clinicQuery({
  args: {},
  handler: async (ctx) => {
    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return clinic;
  },
});

export const leave = clinicMutation({
  args: {},
  handler: async (ctx) => {
    const membership = await loadMember(ctx, ctx.userId, ctx.clinicId);
    if (!membership || !isActiveMember(membership)) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    const role = await ctx.db.get(membership.roleId);
    if (role?.name === SYSTEM_ROLES.OWNER) {
      throw new AppError(ERROR_CODES.CANNOT_LEAVE_AS_OWNER);
    }

    const timestamp = now();
    await ctx.db.patch(membership._id, { deletedAt: timestamp });

    const dentist = await findDentistByMember(ctx, membership._id);
    if (dentist) {
      await ctx.db.patch(dentist._id, {
        deletedAt: timestamp,
        updatedAt: timestamp,
      });
    }

    if (ctx.currentUser.activeClinicId === ctx.clinicId) {
      await ctx.db.patch(ctx.userId, { activeClinicId: undefined });
    }

    return {
      clinicId: ctx.clinicId,
      memberId: membership._id,
      success: true,
    };
  },
});

export const checkSlug = authedQuery({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const slug = args.slug.trim().toLowerCase();
    if (slug.length === 0) {
      return { available: false, slug };
    }

    const existing = await ctx.db
      .query("clinics")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();

    return {
      available: existing === null,
      slug,
    };
  },
});

export const transferOwnership = clinicMutation({
  args: {
    newOwnerId: v.id("users"),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    if (!ctx.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    await verifyCurrentPassword(
      ctx as unknown as GenericActionCtx<GenericDataModel>,
      ctx.currentUser,
      args.password,
    );

    await transferClinicOwnership(ctx, {
      clinicId: ctx.clinicId,
      currentOwnerId: ctx.userId,
      newOwnerId: args.newOwnerId,
    });

    return {
      success: true as const,
      message: "Ownership transferred successfully.",
    };
  },
});
