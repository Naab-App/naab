import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Doc, Id } from '../convex/_generated/dataModel';
import {
  FIVE_MINUTES_MS,
  uniqueNotificationUserIds
} from '../convex/model/notifications';
import { bootstrapClinic, createAuthedUser, makeTest } from './helpers';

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

    const notifications = await loadNotificationsForUser(fx.t, other.user.userId);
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

    const notifications = await loadNotificationsForUser(fx.t, other.user.userId);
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

    const notifications = await loadNotificationsForUser(fx.t, other.user.userId);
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

    const notifications = await loadNotificationsForUser(fx.t, other.user.userId);
    const shiftNotes = notifications.filter(
      (n) => n.type === 'visit_shifted' || n.type === 'visits_bulk_shifted'
    );
    expect(shiftNotes.length).toBeGreaterThanOrEqual(2);
  });
});

describe('notification triggers — payment received', () => {
  test('notifies a dentist with commission > 0 when someone else records a payment', async () => {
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
    const { invoiceId } = await fx.owner.authed.mutation(
      api.invoices.create,
      {
        clinicId: fx.clinicId,
        visitId
      }
    );

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId,
      paidByPatientId: fx.patientId,
      amount: 100,
      method: 'cash'
    });

    const notifications = await loadNotificationsForUser(fx.t, other.user.userId);
    const paymentNotes = notifications.filter(
      (n) => n.type === 'payment_received'
    );
    expect(paymentNotes).toHaveLength(1);
    const meta = paymentNotes[0]?.metadata as
      | { yourCut?: number; commissionRate?: number }
      | undefined;
    expect(meta?.commissionRate).toBe(30);
    expect(meta?.yourCut).toBe(30);
  });

  test('does not notify a dentist with 0 commission', async () => {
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
    const { invoiceId } = await fx.owner.authed.mutation(
      api.invoices.create,
      {
        clinicId: fx.clinicId,
        visitId
      }
    );

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId,
      paidByPatientId: fx.patientId,
      amount: 50,
      method: 'cash'
    });

    const notifications = await loadNotificationsForUser(fx.t, zero.user.userId);
    expect(
      notifications.filter((n) => n.type === 'payment_received')
    ).toHaveLength(0);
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
    expect(
      adminNotifs.filter((n) => n.type === 'staff_removed')
    ).toHaveLength(1);
    const ownerNotifs = await loadNotificationsForUser(fx.t, fx.owner.userId);
    expect(
      ownerNotifs.filter((n) => n.type === 'staff_removed')
    ).toHaveLength(0);
    const staffNotifs = await loadNotificationsForUser(fx.t, staff.user.userId);
    expect(
      staffNotifs.filter((n) => n.type === 'staff_removed')
    ).toHaveLength(0);
  });
});
