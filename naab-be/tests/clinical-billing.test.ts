import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import {
  bootstrapClinic,
  createAuthedUser,
  getSystemRoleId,
  makeTest
} from './helpers';

describe('clinical billing', () => {
  test('dentist auto-assigns owned visits', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, 'dentist');
    const { userId, authed } = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist User'
    });

    const snapshot = await t.run(async (ctx) => {
      const memberId = await ctx.db.insert('clinicMembers', {
        userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
      const dentistId = await ctx.db.insert('dentists', {
        memberId,
        color: '#123456',
        commissionRate: 10,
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

      return { dentistId, branchId };
    });

    const { id: patientId } = await authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Patient'
    });

    const { visitId } = await authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      branchId: snapshot.branchId
    });

    const visit = await t.run(async (ctx) => await ctx.db.get(visitId));

    expect(visit?.dentistId).toBe(snapshot.dentistId);
  });

  test('deleting a paid visit refunds the payer through ledger credit', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const setup = await t.run(async (ctx) => {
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
        color: '#abcdef',
        commissionRate: 10,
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

      return { dentistId, branchId };
    });

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Payer Patient'
    });
    const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
      clinicId,
      name: 'Filling',
      price: 110
    });
    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId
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
      amount: 110,
      method: 'cash'
    });

    await owner.authed.mutation(api.visits.remove, {
      clinicId,
      visitId
    });

    const snapshot = await t.run(async (ctx) => {
      const invoice = await ctx.db.get(invoiceId);
      const payment = await ctx.db.get(paymentId);
      const ledger = await ctx.db
        .query('patientLedger')
        .withIndex('by_patient', (q) => q.eq('patientId', patientId))
        .collect();
      const refunds = await ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
        .collect();
      const patient = await ctx.db.get(patientId);

      return { invoice, payment, ledger, refunds, patient };
    });

    expect(snapshot.invoice).toBeNull();
    expect(snapshot.payment?.effectiveAmount).toBe(0);
    expect(snapshot.refunds).toHaveLength(1);
    expect(snapshot.refunds[0]?.amount).toBe(110);
    expect(snapshot.ledger).toHaveLength(1);
    expect(snapshot.ledger[0]?.amount).toBe(110);
    expect(snapshot.patient?.balance).toBe(110);
  });
});
