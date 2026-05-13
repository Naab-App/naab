import { v, type Value } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { SYSTEM_ROLES } from '../lib/rbac/constants';
import type { SubscriptionPlanId } from '../lib/subscriptions';

export const notificationContextIdValidator = v.union(v.string(), v.null());

export const notificationCreateFields = {
  clinicId: v.union(v.id('clinics'), v.null()),
  actorUserId: v.union(v.id('users'), v.null()),
  type: v.string(),
  title: v.string(),
  body: v.union(v.string(), v.null()),
  actionUrl: v.union(v.string(), v.null()),
  entityType: v.union(v.string(), v.null()),
  entityId: notificationContextIdValidator
} as const;

export type NotificationMetadata = Record<string, Value>;

export type NotificationCreateInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'> | null;
  actorUserId: Id<'users'> | null;
  type: string;
  title: string;
  body: string | null;
  actionUrl: string | null;
  entityType: string | null;
  entityId: string | null;
  metadata?: NotificationMetadata | null;
  groupKey?: string | null;
};

type NotificationWriterCtx = Pick<MutationCtx, 'db'>;
type NotificationReaderCtx = Pick<QueryCtx | MutationCtx, 'db'>;

export function uniqueNotificationUserIds(
  userIds: readonly Id<'users'>[]
): Id<'users'>[] {
  return [...new Set(userIds)];
}

export async function createNotification(
  ctx: NotificationWriterCtx,
  input: NotificationCreateInput
) {
  const user = await ctx.db.get(input.userId);
  if (!user) {
    return null;
  }

  const now = Date.now();

  return await ctx.db.insert('notifications', {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: input.type,
    title: input.title,
    body: input.body,
    actionUrl: input.actionUrl,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata ?? undefined,
    groupKey: input.groupKey ?? null,
    isRead: false,
    readAt: null,
    createdAt: now,
    updatedAt: now
  });
}

export async function createNotificationsForUsers(
  ctx: NotificationWriterCtx,
  input: Omit<NotificationCreateInput, 'userId'> & {
    userIds: readonly Id<'users'>[];
  }
) {
  const userIds = uniqueNotificationUserIds(input.userIds);
  const notificationIds = await Promise.all(
    userIds.map((userId) =>
      createNotification(ctx, {
        userId,
        clinicId: input.clinicId,
        actorUserId: input.actorUserId,
        type: input.type,
        title: input.title,
        body: input.body,
        actionUrl: input.actionUrl,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: input.metadata ?? null,
        groupKey: input.groupKey ?? null
      })
    )
  );

  return notificationIds.filter(
    (notificationId): notificationId is Id<'notifications'> =>
      notificationId !== null
  );
}

function subscriptionPlanDisplayName(plan: SubscriptionPlanId): string {
  return plan.charAt(0) + plan.slice(1).toLowerCase();
}

async function findNotificationByGroupKey(
  ctx: NotificationReaderCtx,
  userId: Id<'users'>,
  groupKey: string
): Promise<Doc<'notifications'> | null> {
  return await ctx.db
    .query('notifications')
    .withIndex('by_user_and_group_key_and_updated_at', (q) =>
      q.eq('userId', userId).eq('groupKey', groupKey)
    )
    .first();
}

export type TrialEndingNotificationInput = {
  clinicId: Id<'clinics'>;
  clinicName: string;
  ownerUserId: Id<'users'>;
  subscriptionId: Id<'clinicSubscriptions'>;
  plan: SubscriptionPlanId;
  trialEndsAt: number;
  daysRemaining: number;
};

export async function notifyClinicOwnerTrialEnding(
  ctx: NotificationWriterCtx,
  input: TrialEndingNotificationInput
): Promise<Id<'notifications'> | null> {
  const groupKey = `trial_ending:${input.clinicId}:${input.trialEndsAt}:${input.daysRemaining}`;
  const existing = await findNotificationByGroupKey(
    ctx,
    input.ownerUserId,
    groupKey
  );

  if (existing) {
    return existing._id;
  }

  const dayLabel =
    input.daysRemaining === 1 ? '1 day' : `${input.daysRemaining} days`;

  return await createNotification(ctx, {
    userId: input.ownerUserId,
    clinicId: input.clinicId,
    actorUserId: null,
    type: 'trial_ending',
    title: `${input.clinicName} trial ends in ${dayLabel}`,
    body: 'Choose a plan to keep using Naab after the trial ends.',
    actionUrl: '/settings?tab=billing',
    entityType: 'subscription',
    entityId: input.subscriptionId as string,
    groupKey,
    metadata: {
      clinicId: input.clinicId as string,
      clinicName: input.clinicName,
      subscriptionId: input.subscriptionId as string,
      plan: input.plan,
      trialEndsAt: input.trialEndsAt,
      daysRemaining: input.daysRemaining
    }
  });
}

export type PlanChangedNotificationInput = {
  clinicId: Id<'clinics'>;
  clinicName: string;
  ownerUserId: Id<'users'>;
  actorUserId: Id<'users'> | null;
  subscriptionId: Id<'clinicSubscriptions'>;
  previousPlan: SubscriptionPlanId;
  nextPlan: SubscriptionPlanId;
};

export async function notifyClinicOwnerPlanChanged(
  ctx: NotificationWriterCtx,
  input: PlanChangedNotificationInput
): Promise<Id<'notifications'> | null> {
  const previousPlan = subscriptionPlanDisplayName(input.previousPlan);
  const nextPlan = subscriptionPlanDisplayName(input.nextPlan);

  return await createNotification(ctx, {
    userId: input.ownerUserId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'plan_changed',
    title: `Plan changed for ${input.clinicName}`,
    body: `Your clinic plan changed from ${previousPlan} to ${nextPlan}.`,
    actionUrl: null,
    entityType: 'subscription',
    entityId: input.subscriptionId as string,
    metadata: {
      clinicId: input.clinicId as string,
      clinicName: input.clinicName,
      subscriptionId: input.subscriptionId as string,
      previousPlan: input.previousPlan,
      nextPlan: input.nextPlan
    }
  });
}

export const FIVE_MINUTES_MS = 5 * 60 * 1000;

async function findLiveGroupedNotification(
  ctx: NotificationReaderCtx,
  userId: Id<'users'>,
  groupKey: string,
  mergeWindowMs: number
): Promise<Doc<'notifications'> | null> {
  const cutoff = Date.now() - mergeWindowMs;
  const existing = await ctx.db
    .query('notifications')
    .withIndex('by_user_and_group_key_and_updated_at', (q) =>
      q.eq('userId', userId).eq('groupKey', groupKey)
    )
    .order('desc')
    .first();

  if (!existing || existing.updatedAt < cutoff) {
    return null;
  }

  return existing;
}

export type VisitShiftInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'>;
  actorUserId: Id<'users'> | null;
  visitId: Id<'visits'>;
  patientName: string;
  patientId: Id<'patients'>;
  previousScheduledAt: number | null;
  nextScheduledAt: number | null;
};

export function buildShiftGroupKey(userId: Id<'users'>): string {
  return `visit_shift:${userId}`;
}

export async function upsertVisitShiftNotification(
  ctx: NotificationWriterCtx,
  input: VisitShiftInput
): Promise<Id<'notifications'> | null> {
  const groupKey = buildShiftGroupKey(input.userId);
  const existing = await findLiveGroupedNotification(
    ctx,
    input.userId,
    groupKey,
    FIVE_MINUTES_MS
  );

  if (existing) {
    const existingMeta =
      (existing.metadata as
        | {
            visitIds?: readonly string[];
            patientName?: string;
            primaryScheduledAt?: number | null;
          }
        | null
        | undefined) ?? {};
    const existingVisitIds = Array.isArray(existingMeta.visitIds)
      ? existingMeta.visitIds
      : [];
    const mergedVisitIds = Array.from(
      new Set([...existingVisitIds, input.visitId as string])
    );
    const now = Date.now();

    if (mergedVisitIds.length === 1) {
      await ctx.db.patch(existing._id, {
        type: 'visit_shifted',
        title: `Visit rescheduled for ${input.patientName}`,
        body: null,
        actionUrl: `/patients/${input.patientId}`,
        entityType: 'visit',
        entityId: input.visitId as string,
        actorUserId: input.actorUserId,
        metadata: {
          visitIds: mergedVisitIds,
          patientName: input.patientName,
          patientId: input.patientId as string,
          previousScheduledAt: input.previousScheduledAt,
          nextScheduledAt: input.nextScheduledAt,
          count: 1
        },
        isRead: false,
        readAt: null,
        updatedAt: now
      });

      return existing._id;
    }

    await ctx.db.patch(existing._id, {
      type: 'visits_bulk_shifted',
      title: `${mergedVisitIds.length} visits rescheduled`,
      body: null,
      actionUrl: '/reservations',
      entityType: 'visit',
      entityId: null,
      actorUserId: input.actorUserId,
      metadata: {
        visitIds: mergedVisitIds,
        count: mergedVisitIds.length,
        primaryScheduledAt:
          existingMeta.primaryScheduledAt ?? input.nextScheduledAt
      },
      isRead: false,
      readAt: null,
      updatedAt: now
    });

    return existing._id;
  }

  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'visit_shifted',
    title: `Visit rescheduled for ${input.patientName}`,
    body: null,
    actionUrl: `/patients/${input.patientId}`,
    entityType: 'visit',
    entityId: input.visitId as string,
    groupKey,
    metadata: {
      visitIds: [input.visitId as string],
      patientName: input.patientName,
      patientId: input.patientId as string,
      previousScheduledAt: input.previousScheduledAt,
      nextScheduledAt: input.nextScheduledAt,
      count: 1
    }
  });
}

export async function listClinicAdminUserIds(
  ctx: NotificationReaderCtx,
  clinicId: Id<'clinics'>
): Promise<Id<'users'>[]> {
  const members = await ctx.db
    .query('clinicMembers')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .collect();

  const adminNames = new Set<string>([SYSTEM_ROLES.OWNER, SYSTEM_ROLES.ADMIN]);
  const adminMembers: Id<'users'>[] = [];
  for (const member of members) {
    if (member.deletedAt !== undefined) {
      continue;
    }
    if (member.status === 'pending') {
      continue;
    }
    const role = await ctx.db.get(member.roleId);
    if (!role) {
      continue;
    }
    if (adminNames.has(role.name)) {
      adminMembers.push(member.userId);
    }
  }

  return uniqueNotificationUserIds(adminMembers);
}

export type StaffChangeInput = {
  clinicId: Id<'clinics'>;
  actorUserId: Id<'users'> | null;
  affectedUserId: Id<'users'>;
  affectedUserName: string;
  roleName: string | null;
  changeType: 'added' | 'removed';
};

export async function notifyClinicAdminsOfStaffChange(
  ctx: NotificationWriterCtx,
  input: StaffChangeInput
): Promise<void> {
  const adminUserIds = await listClinicAdminUserIds(ctx, input.clinicId);
  const recipients = adminUserIds.filter(
    (userId) =>
      userId !== input.affectedUserId &&
      (input.actorUserId === null || userId !== input.actorUserId)
  );

  if (recipients.length === 0) {
    return;
  }

  const title =
    input.changeType === 'added'
      ? `${input.affectedUserName} joined the clinic`
      : `${input.affectedUserName} left the clinic`;
  const type = input.changeType === 'added' ? 'staff_added' : 'staff_removed';

  await createNotificationsForUsers(ctx, {
    userIds: recipients,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type,
    title,
    body: input.roleName ? `Role: ${input.roleName}` : null,
    actionUrl: '/staff',
    entityType: 'user',
    entityId: input.affectedUserId as string,
    metadata: {
      affectedUserId: input.affectedUserId as string,
      affectedUserName: input.affectedUserName,
      role: input.roleName
    }
  });
}

export type PaymentNotifyInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'>;
  actorUserId: Id<'users'> | null;
  paymentId: Id<'payments'>;
  invoiceId: Id<'invoices'>;
  patientId: Id<'patients'>;
  patientName: string;
  amount: number;
  commissionRate: number;
  clinicCurrency: string;
};

export async function notifyPaymentReceived(
  ctx: NotificationWriterCtx,
  input: PaymentNotifyInput
): Promise<Id<'notifications'> | null> {
  if (input.actorUserId !== null && input.actorUserId === input.userId) {
    return null;
  }

  const actionUrl = `/sales?highlightId=${input.invoiceId as string}&paymentId=${input.paymentId as string}`;
  const cut =
    Math.round(((input.amount * input.commissionRate) / 100) * 100) / 100;

  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'payment_received',
    title: `Invoice paid for ${input.patientName}`,
    body: null,
    actionUrl,
    entityType: 'payment',
    entityId: input.paymentId as string,
    metadata: {
      paymentId: input.paymentId as string,
      invoiceId: input.invoiceId as string,
      patientId: input.patientId as string,
      patientName: input.patientName,
      recordedByUserId: input.actorUserId
        ? (input.actorUserId as string)
        : null,
      amount: input.amount,
      commissionRate: input.commissionRate,
      yourCut: cut,
      currency: input.clinicCurrency
    }
  });
}

export type VisitAssignedInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'>;
  actorUserId: Id<'users'> | null;
  visitId: Id<'visits'>;
  patientId: Id<'patients'>;
  patientName: string;
  scheduledAt: number | null;
};

export async function notifyVisitAssigned(
  ctx: NotificationWriterCtx,
  input: VisitAssignedInput
): Promise<Id<'notifications'> | null> {
  if (input.actorUserId !== null && input.actorUserId === input.userId) {
    return null;
  }

  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'visit_assigned',
    title: `New visit assigned: ${input.patientName}`,
    body: null,
    actionUrl: `/patients/${input.patientId}`,
    entityType: 'visit',
    entityId: input.visitId as string,
    metadata: {
      visitId: input.visitId as string,
      patientId: input.patientId as string,
      patientName: input.patientName,
      scheduledAt: input.scheduledAt
    }
  });
}

export type VisitCancelledInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'>;
  actorUserId: Id<'users'> | null;
  visitId: Id<'visits'>;
  patientId: Id<'patients'>;
  patientName: string;
  cancellationKind: 'cancelled' | 'no_show';
};

export async function notifyVisitCancelledByOther(
  ctx: NotificationWriterCtx,
  input: VisitCancelledInput
): Promise<Id<'notifications'> | null> {
  if (input.actorUserId !== null && input.actorUserId === input.userId) {
    return null;
  }

  const title =
    input.cancellationKind === 'cancelled'
      ? `Visit cancelled: ${input.patientName}`
      : `Visit marked as no-show: ${input.patientName}`;

  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type:
      input.cancellationKind === 'cancelled'
        ? 'visit_cancelled_by_other'
        : 'visit_no_show_by_other',
    title,
    body: null,
    actionUrl: `/patients/${input.patientId}`,
    entityType: 'visit',
    entityId: input.visitId as string,
    metadata: {
      visitId: input.visitId as string,
      patientId: input.patientId as string,
      patientName: input.patientName,
      cancellationKind: input.cancellationKind
    }
  });
}

export type ClinicInvitedInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'>;
  inviterUserId: Id<'users'>;
  inviterName: string;
  clinicName: string;
  roleName: string | null;
};

export async function notifyClinicInvited(
  ctx: NotificationWriterCtx,
  input: ClinicInvitedInput
): Promise<Id<'notifications'> | null> {
  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.inviterUserId,
    type: 'clinic_invited',
    title: `${input.inviterName} invited you to ${input.clinicName}`,
    body: input.roleName ? `Role: ${input.roleName}` : null,
    actionUrl: '/select-clinic',
    entityType: 'clinic',
    entityId: input.clinicId as string,
    metadata: {
      clinicId: input.clinicId as string,
      clinicName: input.clinicName,
      inviterUserId: input.inviterUserId as string,
      inviterName: input.inviterName,
      role: input.roleName
    }
  });
}
