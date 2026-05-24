import type { Value } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { SYSTEM_ROLES } from '../lib/rbac/constants';
import type { SubscriptionPlanId } from '../lib/subscriptions';

type NotificationCreateInput = {
  userId: Id<'users'>;
  clinicId: Id<'clinics'> | null;
  actorUserId: Id<'users'> | null;
  type: string;
  title: string;
  body: string | null;
  actionUrl: string | null;
  entityType: string | null;
  entityId: string | null;
  metadata?: Record<string, Value> | null;
  groupKey?: string | null;
};

type NotificationWriterCtx = Pick<MutationCtx, 'db'>;
type NotificationReaderCtx = Pick<QueryCtx | MutationCtx, 'db'>;

export const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function uniqueNotificationUserIds(
  userIds: readonly Id<'users'>[]
): Id<'users'>[] {
  return [...new Set(userIds)];
}

function isSelfNotification(
  actorUserId: Id<'users'> | null,
  userId: Id<'users'>
): boolean {
  return actorUserId !== null && actorUserId === userId;
}

async function findGroupedNotification(
  ctx: NotificationReaderCtx,
  userId: Id<'users'>,
  groupKey: string,
  mergeWindowMs?: number
): Promise<Doc<'notifications'> | null> {
  const existing = await ctx.db
    .query('notifications')
    .withIndex('by_user_and_group_key_and_updated_at', (q) =>
      q.eq('userId', userId).eq('groupKey', groupKey)
    )
    .order('desc')
    .first();

  if (!existing) {
    return null;
  }
  if (
    mergeWindowMs !== undefined &&
    existing.updatedAt < Date.now() - mergeWindowMs
  ) {
    return null;
  }

  return existing;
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

async function createNotificationsForUsers(
  ctx: NotificationWriterCtx,
  input: Omit<NotificationCreateInput, 'userId'> & {
    userIds: readonly Id<'users'>[];
  }
) {
  const { userIds, ...rest } = input;
  const notificationIds = await Promise.all(
    uniqueNotificationUserIds(userIds).map((userId) =>
      createNotification(ctx, { ...rest, userId })
    )
  );

  return notificationIds.filter(
    (notificationId): notificationId is Id<'notifications'> =>
      notificationId !== null
  );
}

export async function notifyClinicOwnerTrialEnding(
  ctx: NotificationWriterCtx,
  input: {
    clinicId: Id<'clinics'>;
    clinicName: string;
    ownerUserId: Id<'users'>;
    subscriptionId: Id<'clinicSubscriptions'>;
    plan: SubscriptionPlanId;
    trialEndsAt: number;
    daysRemaining: number;
  }
): Promise<Id<'notifications'> | null> {
  const groupKey = `trial_ending:${input.clinicId}:${input.trialEndsAt}:${input.daysRemaining}`;
  const existing = await findGroupedNotification(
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

export async function notifyClinicOwnerPlanChanged(
  ctx: NotificationWriterCtx,
  input: {
    clinicId: Id<'clinics'>;
    clinicName: string;
    ownerUserId: Id<'users'>;
    actorUserId: Id<'users'> | null;
    subscriptionId: Id<'clinicSubscriptions'>;
    previousPlan: SubscriptionPlanId;
    nextPlan: SubscriptionPlanId;
  }
): Promise<Id<'notifications'> | null> {
  return await createNotification(ctx, {
    userId: input.ownerUserId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'plan_changed',
    title: `Plan changed for ${input.clinicName}`,
    body: `Your clinic plan changed from ${input.previousPlan.charAt(0) + input.previousPlan.slice(1).toLowerCase()} to ${input.nextPlan.charAt(0) + input.nextPlan.slice(1).toLowerCase()}.`,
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

export async function upsertVisitShiftNotification(
  ctx: NotificationWriterCtx,
  input: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
    actorUserId: Id<'users'> | null;
    visitId: Id<'visits'>;
    patientName: string;
    patientId: Id<'patients'>;
    previousScheduledAt: number | null;
    nextScheduledAt: number | null;
  }
): Promise<Id<'notifications'> | null> {
  const groupKey = `visit_shift:${input.userId}`;
  const visitId = input.visitId as string;
  const patientId = input.patientId as string;
  const singleShiftMetadata = (visitIds: string[]) => ({
    visitIds,
    patientName: input.patientName,
    patientId,
    previousScheduledAt: input.previousScheduledAt,
    nextScheduledAt: input.nextScheduledAt,
    count: 1
  });

  const existing = await findGroupedNotification(
    ctx,
    input.userId,
    groupKey,
    FIVE_MINUTES_MS
  );

  if (!existing) {
    return await createNotification(ctx, {
      userId: input.userId,
      clinicId: input.clinicId,
      actorUserId: input.actorUserId,
      type: 'visit_shifted',
      title: `Visit rescheduled for ${input.patientName}`,
      body: null,
      actionUrl: `/patients/${input.patientId}`,
      entityType: 'visit',
      entityId: visitId,
      groupKey,
      metadata: singleShiftMetadata([visitId])
    });
  }

  const existingVisitIds =
    (existing.metadata as { visitIds?: readonly string[] } | undefined)
      ?.visitIds ?? [];
  const mergedVisitIds = Array.from(new Set([...existingVisitIds, visitId]));
  const now = Date.now();
  const isSingle = mergedVisitIds.length === 1;
  await ctx.db.patch(existing._id, {
    ...(isSingle
      ? {
          type: 'visit_shifted',
          title: `Visit rescheduled for ${input.patientName}`,
          body: null,
          actionUrl: `/patients/${input.patientId}`,
          entityType: 'visit',
          entityId: visitId,
          metadata: singleShiftMetadata(mergedVisitIds)
        }
      : {
          type: 'visits_bulk_shifted',
          title: `${mergedVisitIds.length} visits rescheduled`,
          body: null,
          actionUrl: '/reservations',
          entityType: 'visit',
          entityId: null,
          metadata: {
            visitIds: mergedVisitIds,
            count: mergedVisitIds.length,
            primaryScheduledAt:
              (
                existing.metadata as
                  | { primaryScheduledAt?: number | null }
                  | undefined
              )?.primaryScheduledAt ?? input.nextScheduledAt
          }
        }),
    actorUserId: input.actorUserId,
    isRead: false,
    readAt: null,
    updatedAt: now
  });

  return existing._id;
}

async function listClinicAdminUserIds(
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
    if (member.deletedAt !== undefined || member.status === 'pending') {
      continue;
    }
    const role = await ctx.db.get(member.roleId);
    if (role && adminNames.has(role.name)) {
      adminMembers.push(member.userId);
    }
  }

  return uniqueNotificationUserIds(adminMembers);
}

export async function notifyClinicAdminsOfStaffChange(
  ctx: NotificationWriterCtx,
  input: {
    clinicId: Id<'clinics'>;
    actorUserId: Id<'users'> | null;
    affectedUserId: Id<'users'>;
    affectedUserName: string;
    roleName: string | null;
    changeType: 'added' | 'removed';
  }
): Promise<void> {
  const recipients = (
    await listClinicAdminUserIds(ctx, input.clinicId)
  ).filter(
    (userId) =>
      userId !== input.affectedUserId &&
      (input.actorUserId === null || userId !== input.actorUserId)
  );

  if (recipients.length === 0) {
    return;
  }

  const isAdded = input.changeType === 'added';

  await createNotificationsForUsers(ctx, {
    userIds: recipients,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: isAdded ? 'staff_added' : 'staff_removed',
    title: isAdded
      ? `${input.affectedUserName} joined the clinic`
      : `${input.affectedUserName} left the clinic`,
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

export async function notifyPaymentReceived(
  ctx: NotificationWriterCtx,
  input: {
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
  }
): Promise<Id<'notifications'> | null> {
  if (isSelfNotification(input.actorUserId, input.userId)) {
    return null;
  }

  const cut =
    Math.round(((input.amount * input.commissionRate) / 100) * 100) / 100;

  return await createNotification(ctx, {
    userId: input.userId,
    clinicId: input.clinicId,
    actorUserId: input.actorUserId,
    type: 'payment_received',
    title: `Invoice paid for ${input.patientName}`,
    body: null,
    actionUrl: `/sales?highlightId=${input.invoiceId as string}&paymentId=${input.paymentId as string}`,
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

export async function notifyVisitAssigned(
  ctx: NotificationWriterCtx,
  input: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
    actorUserId: Id<'users'> | null;
    visitId: Id<'visits'>;
    patientId: Id<'patients'>;
    patientName: string;
    scheduledAt: number | null;
  }
): Promise<Id<'notifications'> | null> {
  if (isSelfNotification(input.actorUserId, input.userId)) {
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

export async function notifyClinicInvited(
  ctx: NotificationWriterCtx,
  input: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
    inviterUserId: Id<'users'>;
    inviterName: string;
    clinicName: string;
    roleName: string | null;
  }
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
