import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import type { Doc, Id } from '../convex/_generated/dataModel';
import { toMsFromDays } from '../convex/lib/subscriptions';
import {
  FIVE_MINUTES_MS,
  uniqueNotificationUserIds
} from '../convex/model/notifications';
import { bootstrapClinic, createAuthedUser, makeTest } from './helpers';

afterEach(() => {
  vi.useRealTimers();
});

interface ClinicShape {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  branchId: Id<'branches'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
  ownerDentistId: Id<'dentists'>;
  patientId: Id<'patients'>;
}

async function buildClinic(commissionRate = 0): Promise<ClinicShape> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);

  const { ownerDentistId, branchId } = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) {
      throw new Error('owner member missing');
    }
    const dentistId = await ctx.db.insert('dentists', {
      memberId: member._id,
      color: '#112233',
      commissionRate,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    const branchId = await ctx.db.insert('branches', {
      clinicId,
      name: 'Main Branch',
      code: 'MAIN',
      isMain: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return { ownerDentistId: dentistId, branchId };
  });

  const { id: patientId } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName: 'Ali Patient'
  });

  return {
    t,
    clinicId,
    owner,
    ownerDentistId,
    branchId,
    patientId
  };
}

async function addDentistMember(
  ctx: ClinicShape,
  options: {
    email: string;
    name?: string;
    roleName?: 'dentist' | 'admin' | 'receptionist';
    commissionRate?: number;
  }
) {
  const user = await createAuthedUser(ctx.t, {
    email: options.email,
    name: options.name ?? options.email
  });
  const { dentistId } = await ctx.t.run(async (ctx_) => {
    const roleId = await ctx_.db
      .query('roles')
      .withIndex('by_name_and_clinic', (q) =>
        q.eq('name', options.roleName ?? 'dentist').eq('clinicId', null)
      )
      .unique()
      .then((row) => row?._id);
    if (!roleId) {
      throw new Error('role missing');
    }
    const memberId = await ctx_.db.insert('clinicMembers', {
      userId: user.userId,
      clinicId: ctx.clinicId,
      roleId,
      status: 'active',
      joinedAt: Date.now()
    });
    const dentistId = await ctx_.db.insert('dentists', {
      memberId,
      color: '#998877',
      commissionRate: options.commissionRate ?? 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return { dentistId };
  });

  return { user, dentistId };
}

async function loadNotificationsForUser(
  t: ReturnType<typeof makeTest>,
  userId: Id<'users'>
): Promise<Doc<'notifications'>[]> {
  return await t.run(async (ctx) =>
    ctx.db
      .query('notifications')
      .withIndex('by_user_and_created_at', (q) => q.eq('userId', userId))
      .order('desc')
      .collect()
  );
}

describe('uniqueNotificationUserIds', () => {
  test('keeps order while removing duplicate recipients', () => {
    const userIds = ['user_1', 'user_2', 'user_1', 'user_3', 'user_2'] as never;

    expect(uniqueNotificationUserIds(userIds)).toEqual([
      'user_1',
      'user_2',
      'user_3'
    ]);
  });
});

describe('notification triggers — visit assignment', () => {
  test('notifies the dentist when someone else creates a visit for them', async () => {
    const fx = await buildClinic();
    const other = await addDentistMember(fx, {
      email: 'dr.other@example.com'
    });

    await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      other.user.userId
    );
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.type).toBe('visit_assigned');
    expect(notifications[0]?.actorUserId).toBe(fx.owner.userId);
  });

  test('does not notify the creator when they assign themselves', async () => {
    const fx = await buildClinic();

    await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });

    const notifications = await loadNotificationsForUser(fx.t, fx.owner.userId);
    expect(
      notifications.filter((n) => n.type === 'visit_assigned')
    ).toHaveLength(0);
  });
});

describe('notification triggers — visit shift (5 minute merging)', () => {
  test('collapses two rapid reschedules of the same visit into a single notification', async () => {
    const fx = await buildClinic();
    const other = await addDentistMember(fx, {
      email: 'dr.shift@example.com'
    });

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId,
      scheduledAt: Date.now() + 86_400_000
    });

    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId,
      scheduledAt: Date.now() + 2 * 86_400_000
    });
    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId,
      scheduledAt: Date.now() + 3 * 86_400_000
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      other.user.userId
    );
    const shiftNotes = notifications.filter(
      (n) => n.type === 'visit_shifted' || n.type === 'visits_bulk_shifted'
    );
    expect(shiftNotes).toHaveLength(1);
    expect(shiftNotes[0]?.type).toBe('visit_shifted');
    expect(shiftNotes[0]?.isRead).toBe(false);
  });

  test('promotes to bulk notification when multiple distinct visits are shifted in window', async () => {
    const fx = await buildClinic();
    const other = await addDentistMember(fx, {
      email: 'dr.bulk@example.com'
    });

    const { visitId: v1 } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId,
      scheduledAt: Date.now() + 86_400_000
    });
    const { visitId: v2 } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId,
      scheduledAt: Date.now() + 2 * 86_400_000
    });
    const { visitId: v3 } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId,
      scheduledAt: Date.now() + 3 * 86_400_000
    });

    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId: v1,
      scheduledAt: Date.now() + 10 * 86_400_000
    });
    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId: v2,
      scheduledAt: Date.now() + 11 * 86_400_000
    });
    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId: v3,
      scheduledAt: Date.now() + 12 * 86_400_000
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      other.user.userId
    );
    const shiftNotes = notifications.filter(
      (n) => n.type === 'visit_shifted' || n.type === 'visits_bulk_shifted'
    );
    expect(shiftNotes).toHaveLength(1);
    expect(shiftNotes[0]?.type).toBe('visits_bulk_shifted');
    const meta = shiftNotes[0]?.metadata as
      | { visitIds: string[]; count: number }
      | undefined;
    expect(meta?.count).toBe(3);
    expect(meta?.visitIds?.length).toBe(3);
  });

  test('creates a new notification when the merge window has elapsed', async () => {
    const fx = await buildClinic();
    const other = await addDentistMember(fx, {
      email: 'dr.window@example.com'
    });

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId,
      scheduledAt: Date.now() + 86_400_000
    });

    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId,
      scheduledAt: Date.now() + 2 * 86_400_000
    });

    await fx.t.run(async (ctx) => {
      const existing = await ctx.db
        .query('notifications')
        .withIndex('by_user_and_created_at', (q) =>
          q.eq('userId', other.user.userId)
        )
        .collect();
      const shiftRow = existing.find((r) => r.type === 'visit_shifted');
      if (!shiftRow) {
        throw new Error('shift notification not found');
      }
      const stale = Date.now() - FIVE_MINUTES_MS - 1000;
      await ctx.db.patch(shiftRow._id, {
        createdAt: stale,
        updatedAt: stale
      });
    });

    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId,
      scheduledAt: Date.now() + 3 * 86_400_000
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      other.user.userId
    );
    const shiftNotes = notifications.filter(
      (n) => n.type === 'visit_shifted' || n.type === 'visits_bulk_shifted'
    );
    expect(shiftNotes.length).toBeGreaterThanOrEqual(2);
  });
});

describe('notification triggers — payment received', () => {
  test('notifies a dentist when someone else records a payment', async () => {
    const fx = await buildClinic();
    const other = await addDentistMember(fx, {
      email: 'dr.paid@example.com',
      commissionRate: 30
    });

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: other.dentistId,
      branchId: fx.branchId
    });
    const { treatmentId } = await fx.owner.authed.mutation(
      api.treatments.create,
      {
        clinicId: fx.clinicId,
        name: 'Filling',
        price: 500
      }
    );
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId
    });

    const payment = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId,
      paidByPatientId: fx.patientId,
      amount: 100,
      method: 'cash'
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      other.user.userId
    );
    const paymentNotes = notifications.filter(
      (n) => n.type === 'payment_received'
    );
    expect(paymentNotes).toHaveLength(1);
    expect(paymentNotes[0]?.actorUserId).toBe(fx.owner.userId);
    expect(paymentNotes[0]?.actionUrl).toBe(
      `/sales?highlightId=${invoiceId}&paymentId=${payment.paymentId}`
    );
    const meta = paymentNotes[0]?.metadata as
      | {
          paymentId?: string;
          invoiceId?: string;
          recordedByUserId?: string;
          yourCut?: number;
          commissionRate?: number;
        }
      | undefined;
    expect(meta?.paymentId).toBe(payment.paymentId);
    expect(meta?.invoiceId).toBe(invoiceId);
    expect(meta?.recordedByUserId).toBe(fx.owner.userId);
    expect(meta?.commissionRate).toBe(30);
    expect(meta?.yourCut).toBe(30);
  });

  test('notifies a dentist with 0 commission', async () => {
    const fx = await buildClinic();
    const zero = await addDentistMember(fx, {
      email: 'dr.zero@example.com',
      commissionRate: 0
    });

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: zero.dentistId,
      branchId: fx.branchId
    });
    const { treatmentId } = await fx.owner.authed.mutation(
      api.treatments.create,
      {
        clinicId: fx.clinicId,
        name: 'Scaling',
        price: 200
      }
    );
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId
    });

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId,
      paidByPatientId: fx.patientId,
      amount: 50,
      method: 'cash'
    });

    const notifications = await loadNotificationsForUser(
      fx.t,
      zero.user.userId
    );
    const paymentNotes = notifications.filter(
      (n) => n.type === 'payment_received'
    );
    expect(paymentNotes).toHaveLength(1);
    const meta = paymentNotes[0]?.metadata as
      | { yourCut?: number; commissionRate?: number }
      | undefined;
    expect(meta?.commissionRate).toBe(0);
    expect(meta?.yourCut).toBe(0);
  });

  test('notifies every dentist who worked on a treatment plan invoice', async () => {
    const fx = await buildClinic();
    const primary = await addDentistMember(fx, {
      email: 'dr.plan.primary@example.com',
      commissionRate: 10
    });
    const collaborator = await addDentistMember(fx, {
      email: 'dr.plan.collaborator@example.com',
      commissionRate: 20
    });
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: primary.dentistId,
        title: 'Shared plan'
      }
    );
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: primary.dentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    const { treatmentId } = await fx.owner.authed.mutation(
      api.treatments.create,
      {
        clinicId: fx.clinicId,
        name: 'Plan treatment',
        price: 300
      }
    );
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    await fx.t.run(async (ctx) => {
      await ctx.db.insert('visits', {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: collaborator.dentistId,
        branchId: fx.branchId,
        treatmentPlanId,
        status: 'scheduled',
        totalPrice: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });
    const invoice = await fx.t.run(
      async (ctx) =>
        await ctx.db
          .query('invoices')
          .withIndex('by_treatment_plan', (q) =>
            q.eq('treatmentPlanId', treatmentPlanId)
          )
          .unique()
    );
    if (!invoice) {
      throw new Error('invoice missing');
    }

    const payment = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: invoice._id,
      paidByPatientId: fx.patientId,
      amount: 100,
      method: 'cash'
    });

    const primaryNotifications = await loadNotificationsForUser(
      fx.t,
      primary.user.userId
    );
    const collaboratorNotifications = await loadNotificationsForUser(
      fx.t,
      collaborator.user.userId
    );
    const primaryPaymentNotes = primaryNotifications.filter(
      (n) => n.type === 'payment_received'
    );
    const collaboratorPaymentNotes = collaboratorNotifications.filter(
      (n) => n.type === 'payment_received'
    );
    const actionUrl = `/sales?highlightId=${invoice._id}&paymentId=${payment.paymentId}`;

    expect(primaryPaymentNotes).toHaveLength(1);
    expect(collaboratorPaymentNotes).toHaveLength(1);
    expect(primaryPaymentNotes[0]?.actionUrl).toBe(actionUrl);
    expect(collaboratorPaymentNotes[0]?.actionUrl).toBe(actionUrl);
    expect(
      (primaryPaymentNotes[0]?.metadata as { commissionRate?: number })
        .commissionRate
    ).toBe(10);
    expect(
      (collaboratorPaymentNotes[0]?.metadata as { commissionRate?: number })
        .commissionRate
    ).toBe(20);
  });
});

describe('notification triggers — staff changes', () => {
  test('notifies admins when a staff member leaves the clinic', async () => {
    const fx = await buildClinic();
    const staff = await addDentistMember(fx, {
      email: 'dr.leave@example.com',
      commissionRate: 0.1
    });
    const admin = await addDentistMember(fx, {
      email: 'admin.alpha@example.com',
      roleName: 'admin'
    });

    const staffMemberId = await fx.t.run(async (ctx) => {
      const row = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', staff.user.userId).eq('clinicId', fx.clinicId)
        )
        .unique();
      if (!row) {
        throw new Error('staff member row missing');
      }
      return row._id;
    });

    await fx.owner.authed.mutation(api.clinicMembers.remove, {
      clinicId: fx.clinicId,
      memberId: staffMemberId
    });

    const adminNotifs = await loadNotificationsForUser(fx.t, admin.user.userId);
    expect(adminNotifs.filter((n) => n.type === 'staff_removed')).toHaveLength(
      1
    );
    const ownerNotifs = await loadNotificationsForUser(fx.t, fx.owner.userId);
    expect(ownerNotifs.filter((n) => n.type === 'staff_removed')).toHaveLength(
      0
    );
    const staffNotifs = await loadNotificationsForUser(fx.t, staff.user.userId);
    expect(staffNotifs.filter((n) => n.type === 'staff_removed')).toHaveLength(
      0
    );
  });
});

describe('notification triggers - subscriptions', () => {
  test('sends trial ending reminders only to the clinic owner', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const fx = await buildClinic();
    const staff = await addDentistMember(fx, {
      email: 'staff.trial@example.com'
    });
    const subscription = await fx.t.run(async (ctx) => {
      const row = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', fx.clinicId))
        .unique();
      if (!row?.trialEndsAt) {
        throw new Error('trial subscription missing');
      }
      return row;
    });

    vi.setSystemTime(subscription.trialEndsAt - toMsFromDays(7));

    const result = await fx.t.mutation(
      internal.subscriptions.sendTrialEndingReminder,
      {
        subscriptionId: subscription._id,
        expectedVersion: subscription.version,
        reminderDays: 7
      }
    );

    expect(result.sent).toBe(true);

    await fx.t.mutation(internal.subscriptions.sendTrialEndingReminder, {
      subscriptionId: subscription._id,
      expectedVersion: subscription.version,
      reminderDays: 7
    });

    const ownerNotifications = await loadNotificationsForUser(
      fx.t,
      fx.owner.userId
    );
    const ownerTrialNotes = ownerNotifications.filter(
      (notification) => notification.type === 'trial_ending'
    );
    const staffNotifications = await loadNotificationsForUser(
      fx.t,
      staff.user.userId
    );

    expect(ownerTrialNotes).toHaveLength(1);
    expect(ownerTrialNotes[0]?.actionUrl).toBe('/settings?tab=billing');
    expect(ownerTrialNotes[0]?.entityType).toBe('subscription');
    expect(
      (ownerTrialNotes[0]?.metadata as { daysRemaining?: number }).daysRemaining
    ).toBe(7);
    expect(
      staffNotifications.filter(
        (notification) => notification.type === 'trial_ending'
      )
    ).toHaveLength(0);
  });

  test('notifies only the clinic owner when the plan changes', async () => {
    const fx = await buildClinic();
    const staff = await addDentistMember(fx, {
      email: 'staff.plan@example.com'
    });
    const superAdmin = await createAuthedUser(fx.t, {
      email: 'superadmin.plan@example.com',
      isSuperAdmin: true
    });

    await superAdmin.authed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: fx.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active'
    });

    const ownerNotifications = await loadNotificationsForUser(
      fx.t,
      fx.owner.userId
    );
    const staffNotifications = await loadNotificationsForUser(
      fx.t,
      staff.user.userId
    );
    const ownerPlanNotes = ownerNotifications.filter(
      (notification) => notification.type === 'plan_changed'
    );

    expect(ownerPlanNotes).toHaveLength(1);
    expect(ownerPlanNotes[0]?.actorUserId).toBe(superAdmin.userId);
    expect(ownerPlanNotes[0]?.actionUrl).toBeNull();
    expect(
      (ownerPlanNotes[0]?.metadata as { previousPlan?: string }).previousPlan
    ).toBe('STARTER');
    expect(
      (ownerPlanNotes[0]?.metadata as { nextPlan?: string }).nextPlan
    ).toBe('PROFESSIONAL');
    expect(
      staffNotifications.filter(
        (notification) => notification.type === 'plan_changed'
      )
    ).toHaveLength(0);
  });
});
