import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import {
  calculateTrialEndTimestamp,
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  mergeConsumedTrialPlans,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
} from "../lib/subscriptions";
import { SYSTEM_ROLES } from "../lib/rbac/constants";
import { findDentistByMember } from "../model/authz/dentist";
import { isActiveMember, loadMember } from "../model/authz/membership";
import {
  insertDefaultMainBranch,
  listActiveClinicBranches,
} from "../model/branches";
import { insertDefaultDentistForMember } from "../model/dentistProfile";
import {
  persistClinicSubscription,
  upsertAccountTrial,
} from "../model/subscriptions";

const PAID_SUBSCRIPTION_SOURCES = new Set<SubscriptionSourceId>([
  "manual",
  "stripe",
  "admin",
]);

type DentistSeedResult = "seeded" | "skippedAlreadyDentist" | "skippedInactiveMember";

function shouldPreservePaidSubscription(
  subscription: Doc<"clinicSubscriptions"> | null,
): boolean {
  if (!subscription || subscription.deactivatedAt !== undefined) {
    return false;
  }

  return (
    (subscription.status === "active" || subscription.status === "past_due") &&
    PAID_SUBSCRIPTION_SOURCES.has(subscription.source as SubscriptionSourceId)
  );
}

async function seedDefaultDentistForActiveMember(
  ctx: MutationCtx,
  member: Doc<"clinicMembers">,
  at: number,
): Promise<DentistSeedResult> {
  if (member.deletedAt !== undefined || !isActiveMember(member)) {
    return "skippedInactiveMember";
  }
  if (await findDentistByMember(ctx, member._id)) {
    return "skippedAlreadyDentist";
  }

  await insertDefaultDentistForMember(ctx, {
    memberId: member._id,
    at,
  });
  return "seeded";
}

export const grantSuperAdminByEmail = internalMutation({
  args: {
    email: v.string(),
  },
  returns: v.object({
    userId: v.id("users"),
    email: v.string(),
    wasSuperAdmin: v.boolean(),
    isSuperAdmin: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();

    if (!user) {
      throw new Error(`User with email ${email} was not found.`);
    }

    const wasSuperAdmin = user.isSuperAdmin === true;

    if (!wasSuperAdmin) {
      await ctx.db.patch(user._id, {
        isSuperAdmin: true,
      });
    }

    return {
      userId: user._id,
      email,
      wasSuperAdmin,
      isSuperAdmin: true,
    };
  },
});

export const resetAccountTrialsForCurrentOwners = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
    const timestamp = Date.now();
    const trialEndsAt = calculateTrialEndTimestamp(
      DEFAULT_STARTER_TRIAL_PLAN,
      timestamp,
    );
    const ownerIds = new Set<Id<"users">>();

    for (const clinic of clinics) {
      ownerIds.add(clinic.ownerId);
    }

    for (const ownerId of ownerIds) {
      await upsertAccountTrial(ctx, {
        userId: ownerId,
        plan: DEFAULT_STARTER_TRIAL_PLAN,
        source: "system_trial",
        startedAt: timestamp,
        endsAt: trialEndsAt,
      });
    }

    let resetSubscriptions = 0;
    let preservedPaidSubscriptions = 0;

    for (const clinic of clinics) {
      const subscription = await getCurrentClinicSubscription(ctx, clinic._id);
      if (shouldPreservePaidSubscription(subscription)) {
        preservedPaidSubscriptions += 1;
        continue;
      }

      const plan = (subscription?.plan ??
        DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;

      await persistClinicSubscription(ctx, {
        clinicId: clinic._id,
        plan,
        status: "trialing",
        source: "system_trial",
        trialStartedAt: timestamp,
        trialEndsAt,
        trialConsumedPlans: mergeConsumedTrialPlans(
          subscription?.trialConsumedPlans as SubscriptionPlanId[] | undefined,
          plan,
        ),
      });
      resetSubscriptions += 1;
    }

    return {
      ownersReset: ownerIds.size,
      totalClinics: clinics.length,
      resetSubscriptions,
      preservedPaidSubscriptions,
    };
  },
});

export const backfillClinicBranches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skipped = 0;

    for (const clinic of clinics) {
      const activeBranches = await listActiveClinicBranches(ctx, clinic._id);
      if (activeBranches.length > 0) {
        skipped += 1;
        continue;
      }

      await insertDefaultMainBranch(ctx, {
        clinicId: clinic._id,
        clinicName: clinic.name,
        timestamp,
      });
      seeded += 1;
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skipped,
    };
  },
});

export const backfillOwnerDentists = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skippedAlreadyDentist = 0;
    let skippedNoMember = 0;
    let skippedInactiveMember = 0;

    for (const clinic of clinics) {
      const member = await loadMember(ctx, clinic.ownerId, clinic._id);
      if (!member) {
        skippedNoMember += 1;
        continue;
      }

      const result = await seedDefaultDentistForActiveMember(
        ctx,
        member,
        timestamp,
      );
      if (result === "seeded") {
        seeded += 1;
      } else if (result === "skippedAlreadyDentist") {
        skippedAlreadyDentist += 1;
      } else {
        skippedInactiveMember += 1;
      }
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skippedAlreadyDentist,
      skippedNoMember,
      skippedInactiveMember,
    };
  },
});

export const backfillDentistRoleProfiles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const members = await ctx.db.query("clinicMembers").collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skippedAlreadyDentist = 0;
    let skippedInactiveMember = 0;
    let skippedNonDentistRole = 0;

    for (const member of members) {
      const role = await ctx.db.get(member.roleId);
      if (role?.name !== SYSTEM_ROLES.DENTIST) {
        skippedNonDentistRole += 1;
        continue;
      }

      const result = await seedDefaultDentistForActiveMember(
        ctx,
        member,
        timestamp,
      );
      if (result === "seeded") {
        seeded += 1;
      } else if (result === "skippedAlreadyDentist") {
        skippedAlreadyDentist += 1;
      } else {
        skippedInactiveMember += 1;
      }
    }

    return {
      totalMembers: members.length,
      seeded,
      skippedAlreadyDentist,
      skippedInactiveMember,
      skippedNonDentistRole,
    };
  },
});

/** No-op: legacy link fields were removed from the patients schema. */
export const stripPatientLinkFields = internalMutation({
  args: {},
  returns: v.object({
    scanned: v.number(),
    updated: v.number(),
  }),
  handler: async (ctx) => {
    const patients = await ctx.db.query("patients").collect();

    return { scanned: patients.length, updated: 0 };
  },
});
