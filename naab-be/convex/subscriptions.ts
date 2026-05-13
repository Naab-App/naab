import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import {
  authedMutation,
  authedQuery,
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  buildClinicSubscriptionInfo,
  getCurrentClinicSubscription,
  DEFAULT_STARTER_TRIAL_PLAN,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
  SUBSCRIPTION_PLANS,
  subscriptionPlanValidator,
  subscriptionTransitionKindValidator,
  TRIAL_ENDING_NOTIFICATION_DAYS,
  toMsFromDays,
} from "./lib/subscriptions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { isActiveMember } from "./model/authz/membership";
import { notifyClinicOwnerTrialEnding } from "./model/notifications";
import {
  activateClinicPlan,
  cancelClinicPlan,
  changeClinicSubscriptionPlan,
  endClinicSubscriptionAccess,
  getCurrentAccountTrial,
  grantClinicPlanTrial,
  persistClinicSubscription,
  removeClinicSubscription,
  restoreClinicPlan,
  restoreClinicSubscriptionAccess,
} from "./model/subscriptions";

function assertSuperAdmin(ctx: { currentUser: { isSuperAdmin?: boolean } }) {
  if (!ctx.currentUser.isSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

type SubscriptionAdminCtx = Pick<MutationCtx, "db" | "scheduler">;

function assertValidTrialDays(days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Trial days must be a whole number between 1 and 365");
  }
}

async function assertExistingUser(
  ctx: Pick<MutationCtx, "db">,
  userId: Id<"users">,
) {
  const user = await ctx.db.get(userId);
  if (!user || user.emailVerificationTime === undefined) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
  }
}

async function resolveAccessibleClinicForUser(
  ctx: Pick<MutationCtx, "db">,
  userId: Id<"users">,
  clinicId: Id<"clinics">,
) {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    return null;
  }

  if (clinic.ownerId === userId) {
    return clinic;
  }

  const membership = await ctx.db
    .query("clinicMembers")
    .withIndex("by_user_and_clinic", (q) =>
      q.eq("userId", userId).eq("clinicId", clinicId),
    )
    .unique();

  if (
    membership &&
    membership.deletedAt === undefined &&
    isActiveMember(membership)
  ) {
    return clinic;
  }

  return null;
}

async function resolvePrimaryClinicForAdminUser(
  ctx: Pick<MutationCtx, "db">,
  userId: Id<"users">,
  clinicId?: Id<"clinics">,
) {
  const user = await ctx.db.get(userId);
  if (!user || user.emailVerificationTime === undefined) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
  }

  if (clinicId) {
    const clinic = await resolveAccessibleClinicForUser(ctx, userId, clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return clinic;
  }

  if (user.activeClinicId) {
    const activeClinic = await resolveAccessibleClinicForUser(
      ctx,
      userId,
      user.activeClinicId,
    );
    if (activeClinic) {
      return activeClinic;
    }
  }

  const memberships = await ctx.db
    .query("clinicMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  for (const membership of memberships) {
    if (membership.deletedAt !== undefined || !isActiveMember(membership)) {
      continue;
    }

    const clinic = await ctx.db.get(membership.clinicId);
    if (clinic) {
      return clinic;
    }
  }

  const ownedClinic = await ctx.db
    .query("clinics")
    .withIndex("by_owner", (q) => q.eq("ownerId", userId))
    .first();
  if (ownedClinic) {
    return ownedClinic;
  }

  throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
}

async function upsertAdminAccountTrial(
  ctx: Pick<MutationCtx, "db">,
  input: {
    userId: Id<"users">;
    plan: SubscriptionPlanId;
    startedAt: number;
    endsAt: number;
  },
) {
  const existing = await getCurrentAccountTrial(ctx, input.userId);
  const now = Date.now();
  const patch = {
    plan: input.plan,
    source: "admin" as SubscriptionSourceId,
    startedAt: input.startedAt,
    endsAt: input.endsAt,
    updatedAt: now,
  };

  if (existing) {
    await ctx.db.patch(existing._id, patch);
    return;
  }

  await ctx.db.insert("accountTrials", {
    userId: input.userId,
    createdAt: now,
    ...patch,
  });
}

async function syncOwnedTrialSubscriptions(
  ctx: SubscriptionAdminCtx,
  input: {
    userId: Id<"users">;
    trialEndsAt: number;
    deactivatedAt?: number;
  },
) {
  const ownedClinics = await ctx.db
    .query("clinics")
    .withIndex("by_owner", (q) => q.eq("ownerId", input.userId))
    .collect();
  let updatedSubscriptions = 0;

  for (const clinic of ownedClinics) {
    const current = await getCurrentClinicSubscription(ctx, clinic._id);
    if (!current || current.status !== "trialing") {
      continue;
    }

    await persistClinicSubscription(ctx, {
      clinicId: clinic._id,
      plan: current.plan as SubscriptionPlanId,
      status: "trialing",
      source: current.source as SubscriptionSourceId,
      cancelAtPeriodEnd: current.cancelAtPeriodEnd,
      stripeSubscriptionId: current.stripeSubscriptionId,
      trialStartedAt: current.trialStartedAt ?? Date.now(),
      trialEndsAt: input.trialEndsAt,
      periodEndsAt: current.periodEndsAt,
      gracePeriodEndsAt: current.gracePeriodEndsAt,
      trialConsumedPlans: current.trialConsumedPlans as SubscriptionPlanId[],
      deactivatedAt: input.deactivatedAt,
    });
    updatedSubscriptions += 1;
  }

  return updatedSubscriptions;
}

function isTrialEndingNotificationDay(
  days: number,
): days is (typeof TRIAL_ENDING_NOTIFICATION_DAYS)[number] {
  return TRIAL_ENDING_NOTIFICATION_DAYS.includes(days as never);
}

async function endAdminAccountTrial(
  ctx: SubscriptionAdminCtx,
  input: {
    userId: Id<"users">;
    now?: number;
    fallbackPlan?: SubscriptionPlanId;
    requireActiveTrial?: boolean;
  },
) {
  const now = input.now ?? Date.now();
  const currentTrial = await getCurrentAccountTrial(ctx, input.userId);
  if (
    input.requireActiveTrial &&
    (!currentTrial || currentTrial.endsAt <= now)
  ) {
    throw new AppError(ERROR_CODES.SUBSCRIPTION_TRIAL_NOT_ACTIVE);
  }

  const plan = (currentTrial?.plan ??
    input.fallbackPlan ??
    DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;

  await upsertAdminAccountTrial(ctx, {
    userId: input.userId,
    plan,
    startedAt: currentTrial?.startedAt ?? now,
    endsAt: now,
  });

  const updatedSubscriptions = await syncOwnedTrialSubscriptions(ctx, {
    userId: input.userId,
    trialEndsAt: now,
    deactivatedAt: now,
  });

  return {
    trialEndsAt: now,
    updatedSubscriptions,
  };
}

export const getForActiveClinic = authedQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const currentTimestamp = args.currentTimestamp ?? Date.now();
    const activeClinicId = ctx.currentUser.activeClinicId;
    if (!activeClinicId) {
      return null;
    }

    const clinic = await ctx.db.get(activeClinicId);
    if (!clinic) {
      return null;
    }

    return await buildClinicSubscriptionInfo(ctx, clinic, currentTimestamp);
  },
});

export const getForClinic = clinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const currentTimestamp = args.currentTimestamp ?? Date.now();
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_READ);
    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return await buildClinicSubscriptionInfo(ctx, clinic, currentTimestamp);
  },
});

export const getPlans = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_READ);
    const currentSubscription = await getCurrentClinicSubscription(
      ctx,
      ctx.clinicId,
    );

    return {
      plans: SUBSCRIPTION_PLANS,
      currentPlan: currentSubscription?.plan ?? null,
    };
  },
});

export const startTrial = clinicMutation({
  args: {
    plan: subscriptionPlanValidator,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const subscriptionId = await grantClinicPlanTrial(ctx, {
      clinicId: ctx.clinicId,
      accountUserId: clinic.ownerId,
      plan: args.plan as SubscriptionPlanId,
      source: "owner_trial",
      actorUserId: ctx.userId,
    });

    return {
      ...(await buildClinicSubscriptionInfo(ctx, clinic, Date.now())),
      subscriptionId,
    };
  },
});

export const changePlan = clinicMutation({
  args: {
    plan: subscriptionPlanValidator,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    await changeClinicSubscriptionPlan(ctx, {
      clinicId: ctx.clinicId,
      accountUserId: clinic.ownerId,
      plan: args.plan as SubscriptionPlanId,
      actorUserId: ctx.userId,
    });

    return await buildClinicSubscriptionInfo(ctx, clinic, Date.now());
  },
});

export const cancel = clinicMutation({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);

    await cancelClinicPlan(ctx, ctx.clinicId);

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return await buildClinicSubscriptionInfo(ctx, clinic, Date.now());
  },
});

export const restore = clinicMutation({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);

    await restoreClinicPlan(ctx, ctx.clinicId);

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return await buildClinicSubscriptionInfo(ctx, clinic, Date.now());
  },
});

export const adminStartTrial = authedMutation({
  args: {
    clinicId: v.id("clinics"),
    plan: subscriptionPlanValidator,
  },
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const subscriptionId = await grantClinicPlanTrial(ctx, {
      clinicId: clinic._id,
      accountUserId: clinic.ownerId,
      plan: args.plan as SubscriptionPlanId,
      source: "admin",
      allowReuse: true,
      actorUserId: ctx.userId,
    });

    return { subscriptionId };
  },
});

export const adminActivatePlan = authedMutation({
  args: {
    clinicId: v.id("clinics"),
    plan: subscriptionPlanValidator,
    endFreeTrial: v.optional(v.boolean()),
    periodEndsAt: v.optional(v.number()),
    cancelAtPeriodEnd: v.optional(v.boolean()),
    status: v.optional(
      v.union(
        v.literal("active"),
        v.literal("past_due"),
        v.literal("canceled"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const now = Date.now();
    const currentSubscription = await getCurrentClinicSubscription(
      ctx,
      clinic._id,
    );
    const currentTrial = await getCurrentAccountTrial(ctx, clinic.ownerId);
    const nextStatus = args.status ?? "active";
    const isActivatingPaidPlan =
      nextStatus === "active" || nextStatus === "past_due";
    const shouldEndFreeTrial =
      args.endFreeTrial === true &&
      isActivatingPaidPlan &&
      (currentSubscription?.status === "trialing" ||
        (currentTrial !== null && currentTrial.endsAt > now));

    const subscriptionId = await activateClinicPlan(ctx, {
      clinicId: clinic._id,
      plan: args.plan as SubscriptionPlanId,
      source: "admin",
      periodEndsAt: args.periodEndsAt,
      cancelAtPeriodEnd: args.cancelAtPeriodEnd,
      status: nextStatus,
      actorUserId: ctx.userId,
    });

    if (shouldEndFreeTrial) {
      await endAdminAccountTrial(ctx, {
        userId: clinic.ownerId,
        now,
        fallbackPlan: currentSubscription?.plan as
          | SubscriptionPlanId
          | undefined,
      });
    }

    return { subscriptionId };
  },
});

export const adminRemovePlan = authedMutation({
  args: {
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const removedSubscriptionId = await removeClinicSubscription(
      ctx,
      clinic._id,
    );

    return { removedSubscriptionId };
  },
});

export const adminSetUserSubscriptionEnded = authedMutation({
  args: {
    userId: v.id("users"),
    clinicId: v.optional(v.id("clinics")),
    ended: v.boolean(),
  },
  returns: v.object({
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    ended: v.boolean(),
    subscriptionId: v.union(v.id("clinicSubscriptions"), v.null()),
  }),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);

    const clinic = await resolvePrimaryClinicForAdminUser(
      ctx,
      args.userId,
      args.clinicId,
    );
    const subscriptionId = args.ended
      ? await endClinicSubscriptionAccess(ctx, clinic._id)
      : await restoreClinicSubscriptionAccess(ctx, clinic._id);

    return {
      userId: args.userId,
      clinicId: clinic._id,
      ended: args.ended,
      subscriptionId,
    };
  },
});

export const adminExtendUserTrial = authedMutation({
  args: {
    userId: v.id("users"),
    days: v.number(),
  },
  returns: v.object({
    userId: v.id("users"),
    trialEndsAt: v.number(),
    updatedSubscriptions: v.number(),
  }),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    assertValidTrialDays(args.days);
    await assertExistingUser(ctx, args.userId);

    const now = Date.now();
    const currentTrial = await getCurrentAccountTrial(ctx, args.userId);
    const trialEndsAt =
      Math.max(currentTrial?.endsAt ?? now, now) + toMsFromDays(args.days);
    const plan = (currentTrial?.plan ??
      DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;
    await upsertAdminAccountTrial(ctx, {
      userId: args.userId,
      plan,
      startedAt: currentTrial?.startedAt ?? now,
      endsAt: trialEndsAt,
    });
    const updatedSubscriptions = await syncOwnedTrialSubscriptions(ctx, {
      userId: args.userId,
      trialEndsAt,
    });

    return {
      userId: args.userId,
      trialEndsAt,
      updatedSubscriptions,
    };
  },
});

export const adminEndUserTrial = authedMutation({
  args: {
    userId: v.id("users"),
  },
  returns: v.object({
    userId: v.id("users"),
    trialEndsAt: v.number(),
    updatedSubscriptions: v.number(),
  }),
  handler: async (ctx, args) => {
    assertSuperAdmin(ctx);
    await assertExistingUser(ctx, args.userId);

    const result = await endAdminAccountTrial(ctx, {
      userId: args.userId,
      now: Date.now(),
      requireActiveTrial: true,
    });

    return {
      userId: args.userId,
      trialEndsAt: result.trialEndsAt,
      updatedSubscriptions: result.updatedSubscriptions,
    };
  },
});

export const sendTrialEndingReminder = internalMutation({
  args: {
    subscriptionId: v.id("clinicSubscriptions"),
    expectedVersion: v.number(),
    reminderDays: v.number(),
  },
  handler: async (ctx, args) => {
    if (!isTrialEndingNotificationDay(args.reminderDays)) {
      return { sent: false, reason: "invalid_reminder_day" as const };
    }

    const subscription = await ctx.db.get(args.subscriptionId);
    if (!subscription) {
      return { sent: false, reason: "missing_subscription" as const };
    }

    if (subscription.version !== args.expectedVersion) {
      return { sent: false, reason: "version_mismatch" as const };
    }

    if (
      subscription.status !== "trialing" ||
      subscription.trialEndsAt === undefined ||
      subscription.deactivatedAt !== undefined
    ) {
      return { sent: false, reason: "not_active_trial" as const };
    }

    const now = Date.now();
    if (now >= subscription.trialEndsAt) {
      return { sent: false, reason: "trial_expired" as const };
    }

    const reminderAt =
      subscription.trialEndsAt - toMsFromDays(args.reminderDays);
    if (now < reminderAt) {
      return { sent: false, reason: "too_early" as const };
    }

    const clinic = await ctx.db.get(subscription.clinicId);
    if (!clinic) {
      return { sent: false, reason: "missing_clinic" as const };
    }

    const notificationId = await notifyClinicOwnerTrialEnding(ctx, {
      clinicId: clinic._id,
      clinicName: clinic.name,
      ownerUserId: clinic.ownerId,
      subscriptionId: subscription._id,
      plan: subscription.plan as SubscriptionPlanId,
      trialEndsAt: subscription.trialEndsAt,
      daysRemaining: args.reminderDays,
    });

    return {
      sent: notificationId !== null,
      reason:
        notificationId === null
          ? ("missing_owner" as const)
          : ("sent" as const),
      notificationId,
    };
  },
});

export const finalizeTransition = internalMutation({
  args: {
    subscriptionId: v.id("clinicSubscriptions"),
    expectedVersion: v.number(),
    transitionKind: subscriptionTransitionKindValidator,
  },
  handler: async (ctx, args) => {
    const subscription = await ctx.db.get(args.subscriptionId);
    if (!subscription) {
      return { applied: false, reason: "missing" as const };
    }

    if (subscription.version !== args.expectedVersion) {
      return { applied: false, reason: "version_mismatch" as const };
    }

    if (subscription.transitionKind !== args.transitionKind) {
      return { applied: false, reason: "transition_mismatch" as const };
    }

    const now = Date.now();

    if (args.transitionKind === "trial_expiry") {
      await ctx.db.patch(subscription._id, {
        version: subscription.version + 1,
        scheduledTransitionId: undefined,
        transitionKind: undefined,
        updatedAt: now,
        lastTransitionAt: now,
        deactivatedAt: now,
      });

      return { applied: true, reason: "trial_expired" as const };
    }

    await ctx.db.patch(subscription._id, {
      status: subscription.status === "past_due" ? "past_due" : "canceled",
      version: subscription.version + 1,
      scheduledTransitionId: undefined,
      transitionKind: undefined,
      cancelAtPeriodEnd: false,
      gracePeriodEndsAt: undefined,
      updatedAt: now,
      lastTransitionAt: now,
      deactivatedAt: now,
    });

    return { applied: true, reason: "period_ended" as const };
  },
});
