import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import {
  bootstrapClinic,
  createAuthedUser,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type Ctx = Parameters<Parameters<T['run']>[0]>[0];

async function dentistBranch(
  ctx: Ctx,
  clinicId: Id<'clinics'>,
  memberId: Id<'clinicMembers'>,
  color = '#abcdef',
  commissionRate = 10
) {
  const now = Date.now();
  return {
    dentistId: await ctx.db.insert('dentists', {
      memberId,
      color,
      commissionRate,
      createdAt: now,
      updatedAt: now
    }),
    branchId: await ctx.db.insert('branches', {
      clinicId,
      name: 'Main Branch',
      code: 'MAIN',
      isMain: true,
      createdAt: now,
      updatedAt: now
    })
  };
}

async function buildPaidVisit(amount = 110) {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  const { dentistId, branchId } = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) throw new Error('owner member missing');
    return dentistBranch(ctx, clinicId, member._id);
  });

  const { id: patientId } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName: 'Payer Patient'
  });
  const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
    clinicId,
    name: 'Filling',
    price: amount
  });
  const { visitId } = await owner.authed.mutation(api.visits.create, {
    clinicId,
    patientId,
    dentistId,
    branchId,
    scheduledAt: Date.now()
  });
  await owner.authed.mutation(api.visits.addToothTreatment, {
    clinicId,
    visitId,
    treatmentId,
    toothNumber: 11
  });
  const { invoiceId } = await owner.authed.mutation(api.invoices.create, {
    clinicId,
    visitId
  });
  const { paymentId } = await owner.authed.mutation(api.payments.create, {
    clinicId,
    invoiceId,
    paidByPatientId: patientId,
    amount,
    method: 'cash'
  });

  return { t, clinicId, patientId, visitId, invoiceId, paymentId, amount, owner };
}

describe('clinical billing', () => {
  test('dentist auto-assigns owned visits', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, 'dentist');
    const { userId, authed } = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist User'
    });

    const { dentistId, branchId } = await t.run(async (ctx) =>
      dentistBranch(
        ctx,
        clinicId,
        await ctx.db.insert('clinicMembers', {
          userId,
          clinicId,
          roleId: dentistRoleId,
          status: 'active',
          joinedAt: Date.now()
        }),
        '#123456',
        10
      )
    );

    const { id: patientId } = await authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Patient'
    });
    const { visitId } = await authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      branchId
    });

    const visit = await t.run(async (ctx) => await ctx.db.get(visitId));
    expect(visit?.dentistId).toBe(dentistId);
  });

  test('deleting a paid visit refunds the payer through ledger credit', async () => {
    const fx = await buildPaidVisit();
    await fx.owner.authed.mutation(api.visits.remove, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      payment: await ctx.db.get(fx.paymentId),
      ledger: await ctx.db
        .query('patientLedger')
        .withIndex('by_patient', (q) => q.eq('patientId', fx.patientId))
        .collect(),
      patient: await ctx.db.get(fx.patientId)
    }));

    expect(snapshot.invoice).toBeNull();
    expect(snapshot.payment).toBeNull();
    expect(
      snapshot.ledger.find((entry) => entry.type === 'refund_credit')?.amount
    ).toBe(fx.amount);
    expect(snapshot.patient?.balance).toBe(fx.amount);
  });
});
