import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  calculateBillingPeriodEndTimestamp,
  calculateTrialEndTimestamp,
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  mergeConsumedTrialPlans,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
  type SubscriptionStatusId,
  type SubscriptionTransitionKind,
} from "../lib/subscriptions";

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

  if (!transitionKind || nextTransitionAt === undefined) {
    return subscriptionId;
  }

  const scheduledTransitionId = await scheduleTransition(ctx, {
    subscriptionId,
    expectedVersion: version,
    transitionAt: nextTransitionAt,
    transitionKind,
  });

  await ctx.db.patch(subscriptionId, {
    scheduledTransitionId: scheduledTransitionId as string,
  });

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
  },
) {
  const now = Date.now();
  const current = await getCurrentClinicSubscription(ctx, input.clinicId);
  const canFallbackToTrial = (() => {
    if (!current) {
      return true;
    }
    const status = current.status as SubscriptionStatusId;
    if (status === "canceled") {
      return true;
    }
    if (current.deactivatedAt !== undefined) {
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
