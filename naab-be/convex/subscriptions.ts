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
  type SubscriptionPlanId,
  SUBSCRIPTION_PLANS,
  subscriptionPlanValidator,
  subscriptionTransitionKindValidator,
  isTrialEndingNotificationDay,
  toMsFromDays,
} from "./lib/subscriptions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { notifyClinicOwnerTrialEnding } from "./model/notifications";
import {
  activateClinicPlan,
  cancelClinicPlan,
  changeClinicSubscriptionPlan,
  endAdminAccountTrial,
  endClinicSubscriptionAccess,
  extendAdminUserTrial,
  getCurrentAccountTrial,
  grantClinicPlanTrial,
  requireClinicForSubscription,
  resolvePrimaryClinicForAdminUser,
  restoreClinicPlan,
  restoreClinicSubscriptionAccess,
} from "./model/subscriptions";

function assertSuperAdmin(ctx: { currentUser: { isSuperAdmin?: boolean } }) {
  if (!ctx.currentUser.isSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

async function buildManagedClinicSubscriptionInfo(
  ctx: Pick<MutationCtx, "db"> | Pick<import("./_generated/server").QueryCtx, "db">,
  clinicId: Id<"clinics">,
  currentTimestamp: number,
) {
  const clinic = await requireClinicForSubscription(ctx, clinicId);

  return await buildClinicSubscriptionInfo(ctx, clinic, currentTimestamp);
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
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_READ);
    const currentTimestamp = args.currentTimestamp ?? Date.now();

    return await buildManagedClinicSubscriptionInfo(
      ctx,
      ctx.clinicId,
      currentTimestamp,
    );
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
    const clinic = await requireClinicForSubscription(ctx, ctx.clinicId);
    const currentTimestamp = Date.now();
    const subscriptionId = await grantClinicPlanTrial(ctx, {
      clinicId: ctx.clinicId,
      accountUserId: clinic.ownerId,
      plan: args.plan as SubscriptionPlanId,
      source: "owner_trial",
      actorUserId: ctx.userId,
    });

    return {
      ...(await buildClinicSubscriptionInfo(ctx, clinic, currentTimestamp)),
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
    const clinic = await requireClinicForSubscription(ctx, ctx.clinicId);
    await changeClinicSubscriptionPlan(ctx, {
      clinicId: ctx.clinicId,
      accountUserId: clinic.ownerId,
      plan: args.plan as SubscriptionPlanId,
      actorUserId: ctx.userId,
    });

    return await buildManagedClinicSubscriptionInfo(ctx, ctx.clinicId, Date.now());
  },
});

export const cancel = clinicMutation({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);
    await cancelClinicPlan(ctx, ctx.clinicId);

    return await buildManagedClinicSubscriptionInfo(ctx, ctx.clinicId, Date.now());
  },
});

export const restore = clinicMutation({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);
    await restoreClinicPlan(ctx, ctx.clinicId);

    return await buildManagedClinicSubscriptionInfo(ctx, ctx.clinicId, Date.now());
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
    const clinic = await requireClinicForSubscription(ctx, args.clinicId);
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
    const result = await extendAdminUserTrial(ctx, args.userId, args.days);

    return {
      userId: args.userId,
      trialEndsAt: result.trialEndsAt,
      updatedSubscriptions: result.updatedSubscriptions,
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
