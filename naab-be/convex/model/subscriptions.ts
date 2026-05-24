import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { isActiveMember } from "./authz/membership";
import { getVerifiedUserOrThrow } from "./users";
import {
  calculateBillingPeriodEndTimestamp,
  calculateTrialEndTimestamp,
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  mergeConsumedTrialPlans,
  TRIAL_ENDING_NOTIFICATION_DAYS,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
  type SubscriptionStatusId,
  type SubscriptionTransitionKind,
  toMsFromDays,
} from "../lib/subscriptions";
import { notifyClinicOwnerPlanChanged } from "./notifications";

type SubscriptionWriterCtx = Pick<MutationCtx, "db" | "scheduler">;

interface PersistClinicSubscriptionInput {
  clinicId: Id<"clinics">;
  plan: SubscriptionPlanId;
  status: SubscriptionStatusId;
  source: SubscriptionSourceId;
  cancelAtPeriodEnd?: boolean;
  stripeSubscriptionId?: string;
  trialStartedAt?: number;
  trialEndsAt?: number;
  periodEndsAt?: number;
  gracePeriodEndsAt?: number;
  trialConsumedPlans?: SubscriptionPlanId[];
  deactivatedAt?: number;
  actorUserId?: Id<"users"> | null;
}

interface AccountTrialWindow {
  plan: SubscriptionPlanId;
  source: SubscriptionSourceId;
  startedAt: number;
  endsAt: number;
}

async function cancelScheduledTransition(
  ctx: SubscriptionWriterCtx,
  scheduledTransitionId: string | undefined,
) {
  if (!scheduledTransitionId) {
    return;
  }

  await ctx.scheduler.cancel(
    scheduledTransitionId as Id<"_scheduled_functions">,
  );
}

async function scheduleTransition(
  ctx: SubscriptionWriterCtx,
  input: {
    subscriptionId: Id<"clinicSubscriptions">;
    expectedVersion: number;
    transitionAt: number;
    transitionKind: SubscriptionTransitionKind;
  },
) {
  return await ctx.scheduler.runAt(
    input.transitionAt,
    internal.subscriptions.finalizeTransition,
    {
      subscriptionId: input.subscriptionId,
      expectedVersion: input.expectedVersion,
      transitionKind: input.transitionKind,
    },
  );
}

async function scheduleTrialEndingReminders(
  ctx: SubscriptionWriterCtx,
  input: {
    subscriptionId: Id<"clinicSubscriptions">;
    expectedVersion: number;
    trialEndsAt: number;
    now: number;
  },
) {
  await Promise.all(
    TRIAL_ENDING_NOTIFICATION_DAYS.map(async (reminderDays) => {
      const reminderAt = input.trialEndsAt - toMsFromDays(reminderDays);
      if (reminderAt < input.now) {
        return null;
      }

      return await ctx.scheduler.runAt(
        reminderAt,
        internal.subscriptions.sendTrialEndingReminder,
        {
          subscriptionId: input.subscriptionId,
          expectedVersion: input.expectedVersion,
          reminderDays,
        },
      );
    }),
  );
}

export async function persistClinicSubscription(
  ctx: SubscriptionWriterCtx,
  input: PersistClinicSubscriptionInput,
) {
  const now = Date.now();
  const current = await getCurrentClinicSubscription(ctx, input.clinicId);
  const version = (current?.version ?? 0) + 1;
  const nextTransitionAt =
    input.status === "trialing"
      ? input.trialEndsAt
      : input.status === "active" || input.status === "past_due"
        ? input.periodEndsAt
        : undefined;
  const transitionKind: SubscriptionTransitionKind | undefined =
    input.status === "trialing"
      ? "trial_expiry"
      : nextTransitionAt !== undefined
        ? "period_end"
        : undefined;

  if (current) {
    await cancelScheduledTransition(ctx, current.scheduledTransitionId);
  }

  const shouldNotifyPlanChanged =
    current !== null && current.plan !== input.plan;

  const basePatch = {
    plan: input.plan,
    status: input.status,
    source: input.source,
    version,
    cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false,
    stripeSubscriptionId: input.stripeSubscriptionId,
    trialStartedAt: input.trialStartedAt,
    trialEndsAt: input.trialEndsAt,
    periodEndsAt: input.periodEndsAt,
    gracePeriodEndsAt: input.gracePeriodEndsAt,
    transitionKind,
    scheduledTransitionId: undefined,
    trialConsumedPlans:
      input.trialConsumedPlans ?? current?.trialConsumedPlans ?? [],
    updatedAt: now,
    lastTransitionAt: undefined,
    deactivatedAt: input.deactivatedAt,
  };

  let subscriptionId = current?._id;

  if (subscriptionId) {
    await ctx.db.patch(subscriptionId, basePatch);
  } else {
    subscriptionId = await ctx.db.insert("clinicSubscriptions", {
      clinicId: input.clinicId,
      createdAt: now,
      ...basePatch,
    });
  }

  if (transitionKind && nextTransitionAt !== undefined) {
    const scheduledTransitionId = await scheduleTransition(ctx, {
      subscriptionId,
      expectedVersion: version,
      transitionAt: nextTransitionAt,
      transitionKind,
    });

    await ctx.db.patch(subscriptionId, {
      scheduledTransitionId: scheduledTransitionId as string,
    });
  }

  if (input.status === "trialing" && input.trialEndsAt !== undefined) {
    await scheduleTrialEndingReminders(ctx, {
      subscriptionId,
      expectedVersion: version,
      trialEndsAt: input.trialEndsAt,
      now,
    });
  }

  if (shouldNotifyPlanChanged && current) {
    const clinic = await ctx.db.get(input.clinicId);
    if (clinic) {
      await notifyClinicOwnerPlanChanged(ctx, {
        clinicId: input.clinicId,
        clinicName: clinic.name,
        ownerUserId: clinic.ownerId,
        actorUserId: input.actorUserId ?? null,
        subscriptionId,
        previousPlan: current.plan as SubscriptionPlanId,
        nextPlan: input.plan,
      });
    }
  }

  return subscriptionId;
}

export async function getCurrentAccountTrial(
  ctx: Pick<MutationCtx, "db">,
  userId: Id<"users">,
): Promise<Doc<"accountTrials"> | null> {
  return await ctx.db
    .query("accountTrials")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

export async function upsertAccountTrial(
  ctx: Pick<MutationCtx, "db">,
  input: {
    userId: Id<"users">;
    plan: SubscriptionPlanId;
    source: SubscriptionSourceId;
    startedAt: number;
    endsAt: number;
  },
): Promise<AccountTrialWindow> {
  const existing = await getCurrentAccountTrial(ctx, input.userId);
  const timestamp = Date.now();
  const patch = {
    plan: input.plan,
    source: input.source,
    startedAt: input.startedAt,
    endsAt: input.endsAt,
    updatedAt: timestamp,
  };

  if (existing) {
    await ctx.db.patch(existing._id, patch);
  } else {
    await ctx.db.insert("accountTrials", {
      userId: input.userId,
      createdAt: timestamp,
      ...patch,
    });
  }

  return {
    plan: input.plan,
    source: input.source,
    startedAt: input.startedAt,
    endsAt: input.endsAt,
  };
}

async function resolveAccountTrialForGrant(
  ctx: SubscriptionWriterCtx,
  input: {
    accountUserId: Id<"users">;
    plan: SubscriptionPlanId;
    source: Extract<
      SubscriptionSourceId,
      "system_trial" | "owner_trial" | "admin"
    >;
    allowReuse?: boolean;
  },
): Promise<AccountTrialWindow | null> {
  const now = Date.now();

  if (input.allowReuse) {
    return await upsertAccountTrial(ctx, {
      userId: input.accountUserId,
      plan: input.plan,
      source: input.source,
      startedAt: now,
      endsAt: calculateTrialEndTimestamp(input.plan, now),
    });
  }

  const current = await getCurrentAccountTrial(ctx, input.accountUserId);
  if (!current) {
    return await upsertAccountTrial(ctx, {
      userId: input.accountUserId,
      plan: input.plan,
      source: input.source,
      startedAt: now,
      endsAt: calculateTrialEndTimestamp(input.plan, now),
    });
  }

  if (current.endsAt <= now) {
    return null;
  }

  if (current.plan !== input.plan || current.source !== input.source) {
    await ctx.db.patch(current._id, {
      plan: input.plan,
      source: input.source,
      updatedAt: now,
    });
  }

  return {
    plan: input.plan,
    source: input.source,
    startedAt: current.startedAt,
    endsAt: current.endsAt,
  };
}

async function persistClinicTrialFromAccountTrial(
  ctx: SubscriptionWriterCtx,
  input: {
    clinicId: Id<"clinics">;
    plan: SubscriptionPlanId;
    source: Extract<
      SubscriptionSourceId,
      "system_trial" | "owner_trial" | "admin"
    >;
    accountTrial: AccountTrialWindow;
    actorUserId?: Id<"users"> | null;
  },
) {
  const current = await getCurrentClinicSubscription(ctx, input.clinicId);

  return await persistClinicSubscription(ctx, {
    clinicId: input.clinicId,
    plan: input.plan,
    status: "trialing",
    source: input.source,
    trialStartedAt: input.accountTrial.startedAt,
    trialEndsAt: input.accountTrial.endsAt,
    trialConsumedPlans: mergeConsumedTrialPlans(
      current?.trialConsumedPlans as SubscriptionPlanId[] | undefined,
      input.plan,
    ),
    actorUserId: input.actorUserId,
  });
}

export async function grantClinicPlanTrial(
  ctx: SubscriptionWriterCtx,
  input: {
    clinicId: Id<"clinics">;
    accountUserId: Id<"users">;
    plan: SubscriptionPlanId;
    source: Extract<
      SubscriptionSourceId,
      "system_trial" | "owner_trial" | "admin"
    >;
    allowReuse?: boolean;
    actorUserId?: Id<"users"> | null;
  },
) {
  const accountTrial = await resolveAccountTrialForGrant(ctx, input);
  if (!accountTrial) {
    throw new AppError(ERROR_CODES.SUBSCRIPTION_TRIAL_ALREADY_USED);
  }

  return await persistClinicTrialFromAccountTrial(ctx, {
    clinicId: input.clinicId,
    plan: input.plan,
    source: input.source,
    accountTrial,
    actorUserId: input.actorUserId,
  });
}

export async function grantClinicPlanTrialIfAvailable(
  ctx: SubscriptionWriterCtx,
  input: {
    clinicId: Id<"clinics">;
    accountUserId: Id<"users">;
    plan: SubscriptionPlanId;
    source: Extract<
      SubscriptionSourceId,
      "system_trial" | "owner_trial" | "admin"
    >;
    actorUserId?: Id<"users"> | null;
  },
) {
  const accountTrial = await resolveAccountTrialForGrant(ctx, input);
  if (!accountTrial) {
    return null;
  }

  return await persistClinicTrialFromAccountTrial(ctx, {
    clinicId: input.clinicId,
    plan: input.plan,
    source: input.source,
    accountTrial,
    actorUserId: input.actorUserId,
  });
}

export async function activateClinicPlan(
  ctx: SubscriptionWriterCtx,
  input: {
    clinicId: Id<"clinics">;
    plan: SubscriptionPlanId;
    source: Extract<SubscriptionSourceId, "manual" | "stripe" | "admin">;
    periodEndsAt?: number;
    cancelAtPeriodEnd?: boolean;
    stripeSubscriptionId?: string;
    status?: Extract<SubscriptionStatusId, "active" | "past_due" | "canceled">;
    actorUserId?: Id<"users"> | null;
  },
) {
  return await persistClinicSubscription(ctx, {
    clinicId: input.clinicId,
    plan: input.plan,
    status: input.status ?? "active",
    source: input.source,
    periodEndsAt: input.periodEndsAt,
    cancelAtPeriodEnd: input.cancelAtPeriodEnd,
    stripeSubscriptionId: input.stripeSubscriptionId,
    actorUserId: input.actorUserId,
  });
}

function hasExpiredTrial(
  status: SubscriptionStatusId,
  trialEndsAt: number | undefined,
  now: number,
) {
  return (
    status === "trialing" && trialEndsAt !== undefined && now >= trialEndsAt
  );
}

function resolvePlanPeriodEnd(
  current:
    | Awaited<ReturnType<typeof getCurrentClinicSubscription>>
    | null
    | undefined,
  now: number,
) {
  if (current?.periodEndsAt !== undefined && current.periodEndsAt > now) {
    return current.periodEndsAt;
  }

  return calculateBillingPeriodEndTimestamp(now);
}

export async function changeClinicSubscriptionPlan(
  ctx: SubscriptionWriterCtx,
  input: {
    clinicId: Id<"clinics">;
    accountUserId: Id<"users">;
    plan: SubscriptionPlanId;
    actorUserId?: Id<"users"> | null;
  },
) {
  const now = Date.now();
  const current = await getCurrentClinicSubscription(ctx, input.clinicId);
  if (current?.deactivatedAt !== undefined) {
    throw new AppError(ERROR_CODES.SUBSCRIPTION_TRIAL_NOT_ACTIVE);
  }

  const canFallbackToTrial = (() => {
    if (!current) {
      return true;
    }
    const status = current.status as SubscriptionStatusId;
    if (status === "canceled") {
      return true;
    }
    return hasExpiredTrial(status, current.trialEndsAt, now);
  })();

  if (canFallbackToTrial) {
    const trialSubscriptionId = await grantClinicPlanTrialIfAvailable(ctx, {
      clinicId: input.clinicId,
      accountUserId: input.accountUserId,
      plan: input.plan,
      source: "owner_trial",
      actorUserId: input.actorUserId,
    });

    if (trialSubscriptionId) {
      return trialSubscriptionId;
    }
  }

  return await activateClinicPlan(ctx, {
    clinicId: input.clinicId,
    plan: input.plan,
    source: "manual",
    periodEndsAt: resolvePlanPeriodEnd(current, now),
    cancelAtPeriodEnd: false,
    status: "active",
    actorUserId: input.actorUserId,
  });
}

export async function cancelClinicPlan(
  ctx: SubscriptionWriterCtx,
  clinicId: Id<"clinics">,
) {
  const current = await getCurrentClinicSubscription(ctx, clinicId);
  if (!current) {
    return null;
  }

  if (current.cancelAtPeriodEnd || current.status === "canceled") {
    return current._id;
  }

  const now = Date.now();

  const status = current.status as SubscriptionStatusId;

  return await persistClinicSubscription(ctx, {
    clinicId,
    plan: current.plan as SubscriptionPlanId,
    status:
      status === "past_due"
        ? "past_due"
        : status === "trialing"
          ? "trialing"
          : "active",
    source: current.source as SubscriptionSourceId,
    cancelAtPeriodEnd: true,
    stripeSubscriptionId: current.stripeSubscriptionId,
    trialStartedAt: current.trialStartedAt,
    trialEndsAt: current.trialEndsAt,
    periodEndsAt:
      status === "trialing"
        ? current.periodEndsAt
        : resolvePlanPeriodEnd(current, now),
    gracePeriodEndsAt: current.gracePeriodEndsAt,
    trialConsumedPlans: current.trialConsumedPlans as SubscriptionPlanId[],
    deactivatedAt: undefined,
  });
}

export async function restoreClinicPlan(
  ctx: SubscriptionWriterCtx,
  clinicId: Id<"clinics">,
) {
  const current = await getCurrentClinicSubscription(ctx, clinicId);
  if (!current) {
    return null;
  }

  if (!current.cancelAtPeriodEnd || current.status === "canceled") {
    return current._id;
  }

  const status = current.status as SubscriptionStatusId;

  return await persistClinicSubscription(ctx, {
    clinicId,
    plan: current.plan as SubscriptionPlanId,
    status:
      status === "past_due"
        ? "past_due"
        : status === "trialing"
          ? "trialing"
          : "active",
    source: current.source as SubscriptionSourceId,
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: current.stripeSubscriptionId,
    trialStartedAt: current.trialStartedAt,
    trialEndsAt: current.trialEndsAt,
    periodEndsAt: current.periodEndsAt,
    gracePeriodEndsAt: current.gracePeriodEndsAt,
    trialConsumedPlans: current.trialConsumedPlans as SubscriptionPlanId[],
    deactivatedAt: undefined,
  });
}

export async function endClinicSubscriptionAccess(
  ctx: SubscriptionWriterCtx,
  clinicId: Id<"clinics">,
) {
  const current = await getCurrentClinicSubscription(ctx, clinicId);
  if (!current) {
    return null;
  }

  await cancelScheduledTransition(ctx, current.scheduledTransitionId);
  const now = Date.now();
  await ctx.db.patch(current._id, {
    status: "canceled",
    version: current.version + 1,
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: undefined,
    periodEndsAt: now,
    gracePeriodEndsAt: undefined,
    transitionKind: undefined,
    scheduledTransitionId: undefined,
    updatedAt: now,
    lastTransitionAt: now,
    deactivatedAt: now,
  });

  return current._id;
}

export async function restoreClinicSubscriptionAccess(
  ctx: SubscriptionWriterCtx,
  clinicId: Id<"clinics">,
) {
  const current = await getCurrentClinicSubscription(ctx, clinicId);
  const now = Date.now();

  return await persistClinicSubscription(ctx, {
    clinicId,
    plan: (current?.plan ?? DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId,
    status: "active",
    source: "admin",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: current?.stripeSubscriptionId,
    periodEndsAt:
      current?.periodEndsAt !== undefined && current.periodEndsAt > now
        ? current.periodEndsAt
        : calculateBillingPeriodEndTimestamp(now),
    trialConsumedPlans: current?.trialConsumedPlans as
      | SubscriptionPlanId[]
      | undefined,
    deactivatedAt: undefined,
  });
}

export async function removeClinicSubscription(
  ctx: SubscriptionWriterCtx,
  clinicId: Id<"clinics">,
) {
  const current = await getCurrentClinicSubscription(ctx, clinicId);
  if (!current) {
    return null;
  }

  await cancelScheduledTransition(ctx, current.scheduledTransitionId);
  const now = Date.now();
  const trialStillActive =
    current.trialEndsAt !== undefined && now < current.trialEndsAt;
  await ctx.db.patch(current._id, {
    status: "canceled",
    version: current.version + 1,
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: undefined,
    periodEndsAt: now,
    gracePeriodEndsAt: undefined,
    transitionKind: undefined,
    scheduledTransitionId: undefined,
    updatedAt: now,
    lastTransitionAt: now,
    deactivatedAt: trialStillActive ? undefined : now,
  });

  return current._id;
}

export function assertValidAdminTrialDays(days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new Error("Trial days must be a whole number between 1 and 365");
  }
}

type SubscriptionReadCtx = Pick<MutationCtx, "db"> | Pick<import("../_generated/server").QueryCtx, "db">;

export async function requireClinicForSubscription(
  ctx: SubscriptionReadCtx,
  clinicId: Id<"clinics">,
): Promise<Doc<"clinics">> {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  return clinic;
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

export async function resolvePrimaryClinicForAdminUser(
  ctx: Pick<MutationCtx, "db">,
  userId: Id<"users">,
  clinicId?: Id<"clinics">,
) {
  await getVerifiedUserOrThrow(ctx, userId);

  if (clinicId) {
    const clinic = await resolveAccessibleClinicForUser(ctx, userId, clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    return clinic;
  }

  const user = await ctx.db.get(userId);
  if (!user) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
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

async function syncOwnedTrialSubscriptions(
  ctx: SubscriptionWriterCtx,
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

export async function endAdminAccountTrial(
  ctx: SubscriptionWriterCtx,
  input: {
    userId: Id<"users">;
    now?: number;
    fallbackPlan?: SubscriptionPlanId;
    requireActiveTrial?: boolean;
  },
) {
  if (input.requireActiveTrial) {
    await getVerifiedUserOrThrow(ctx, input.userId);
  }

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

  await upsertAccountTrial(ctx, {
    userId: input.userId,
    plan,
    source: "admin",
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

export async function extendAdminUserTrial(
  ctx: SubscriptionWriterCtx,
  userId: Id<"users">,
  days: number,
) {
  assertValidAdminTrialDays(days);
  await getVerifiedUserOrThrow(ctx, userId);

  const now = Date.now();
  const currentTrial = await getCurrentAccountTrial(ctx, userId);
  const trialEndsAt =
    Math.max(currentTrial?.endsAt ?? now, now) + toMsFromDays(days);
  const plan = (currentTrial?.plan ??
    DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;

  await upsertAccountTrial(ctx, {
    userId,
    plan,
    source: "admin",
    startedAt: currentTrial?.startedAt ?? now,
    endsAt: trialEndsAt,
  });

  const updatedSubscriptions = await syncOwnedTrialSubscriptions(ctx, {
    userId,
    trialEndsAt,
  });

  return {
    trialEndsAt,
    updatedSubscriptions,
  };
}
