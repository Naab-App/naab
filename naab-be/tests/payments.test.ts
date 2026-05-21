import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  expectRejectedWithCode,
  makeTest
} from './helpers';

type Fx = {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  invoiceId: Id<'invoices'>;
  visitId: Id<'visits'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
};

async function setupBillableInvoice(treatmentPrice = 200): Promise<Fx> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  const setup = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) throw new Error('owner member missing');
    return {
      dentistId: await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#abcdef',
        commissionRate: 10,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }),
      branchId: await ctx.db.insert('branches', {
        clinicId,
        name: 'Main Branch',
        code: 'MAIN',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    };
  });

  const { id: patientId } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName: 'Payer Patient'
  });
  const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
    clinicId,
    name: 'Filling',
    price: treatmentPrice
  });
  const { visitId } = await owner.authed.mutation(api.visits.create, {
    clinicId,
    patientId,
    dentistId: setup.dentistId,
    branchId: setup.branchId,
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

  return { t, clinicId, patientId, invoiceId, visitId, owner };
}

async function seedPatientBalance(fx: Fx, amount: number): Promise<void> {
  await fx.t.run(async (ctx) => {
    await ctx.db.insert('patientLedger', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      amount,
      balanceAfter: amount,
      type: 'manual_adjustment',
      refType: 'seed',
      refId: 'seed',
      createdBy: fx.owner.userId,
      createdAt: Date.now()
    });
    await ctx.db.patch(fx.patientId, { balance: amount });
  });
}

function pay(
  fx: Fx,
  amount: number,
  method: 'cash' | 'credit' = 'cash',
  extra?: { paidAt?: number }
) {
  return fx.owner.authed.mutation(api.payments.create, {
    clinicId: fx.clinicId,
    invoiceId: fx.invoiceId,
    paidByPatientId: fx.patientId,
    amount,
    method,
    ...extra
  });
}

async function createStranger(fx: Fx): Promise<Id<'patients'>> {
  const { id } = await fx.owner.authed.mutation(api.patients.create, {
    clinicId: fx.clinicId,
    fullName: 'Unrelated payer'
  });
  return id;
}

async function invoicePayState(fx: Fx) {
  return fx.t.run(async (ctx) => ({
    invoice: await ctx.db.get(fx.invoiceId),
    patient: await ctx.db.get(fx.patientId),
    payments: await ctx.db
      .query('payments')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
      .collect()
  }));
}

describe('payments — input validation', () => {
  test.each([0, -50])(
    'rejects invalid amount %s with INVALID_PAYMENT_AMOUNT',
    async (amount) => {
      const fx = await setupBillableInvoice();
      await expectRejectedWithCode(
        pay(fx, amount),
        ERROR_CODES.INVALID_PAYMENT_AMOUNT
      );
    }
  );

  test('rejects payments larger than the invoice total with INVOICE_OVERPAYMENT', async () => {
    const fx = await setupBillableInvoice(100);
    await expectRejectedWithCode(
      pay(fx, 200),
      ERROR_CODES.INVOICE_OVERPAYMENT
    );
  });

  test('rejects an additional payment that would tip the invoice over', async () => {
    const fx = await setupBillableInvoice(100);
    await pay(fx, 60);
    await expectRejectedWithCode(pay(fx, 50), ERROR_CODES.INVOICE_OVERPAYMENT);
  });

  test('payment exactly matching the remaining balance is accepted', async () => {
    const fx = await setupBillableInvoice(100);
    await pay(fx, 60);
    await pay(fx, 40);
    const invoice = await fx.t.run(async (ctx) => ctx.db.get(fx.invoiceId));
    expect(invoice?.paidAmount).toBe(100);
    expect(invoice?.totalAmount).toBe(100);
  });

  test('rejects payment amount update that would exceed the invoice total', async () => {
    const fx = await setupBillableInvoice(100);
    const { paymentId } = await pay(fx, 40);
    await pay(fx, 40);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.payments.update, {
        clinicId: fx.clinicId,
        paymentId,
        amount: 70
      }),
      ERROR_CODES.INVOICE_OVERPAYMENT
    );
  });
});

describe('payments — allowed payer', () => {
  test('rejects create when paidByPatientId is not invoice patient or family head', async () => {
    const fx = await setupBillableInvoice(100);
    const strangerId = await createStranger(fx);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: strangerId,
        amount: 10,
        method: 'cash'
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('rejects createSplit when paidByPatientId is not invoice patient or family head', async () => {
    const fx = await setupBillableInvoice(100);
    const strangerId = await createStranger(fx);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: strangerId,
        entries: [
          { amount: 50, method: 'cash' },
          { amount: 50, method: 'cash' }
        ]
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('allows payment when paidByPatientId is the family head for a family invoice', async () => {
    const fx = await setupBillableInvoice(100);
    const { id: headPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      { clinicId: fx.clinicId, fullName: 'Family Head' }
    );
    const { familyId } = await fx.owner.authed.mutation(api.families.create, {
      clinicId: fx.clinicId,
      name: 'Pay family',
      headPatientId
    });
    await fx.owner.authed.mutation(api.patients.update, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      familyId
    });
    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: headPatientId,
      amount: 100,
      method: 'cash'
    });
    const invoice = await fx.t.run(async (ctx) => ctx.db.get(fx.invoiceId));
    expect(invoice?.paidAmount).toBe(100);
  });
});

describe('payments — credit method', () => {
  test('rejects credit payment when payer has no positive balance', async () => {
    const fx = await setupBillableInvoice(100);
    await expectRejectedWithCode(
      pay(fx, 50, 'credit'),
      ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE
    );
  });

  test('credit payment debits the payer ledger by the payment amount', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 200);
    await pay(fx, 60, 'credit');
    const snapshot = await fx.t.run(async (ctx) => ({
      patient: await ctx.db.get(fx.patientId),
      ledger: await ctx.db
        .query('patientLedger')
        .withIndex('by_patient', (q) => q.eq('patientId', fx.patientId))
        .collect()
    }));
    expect(snapshot.patient?.balance).toBe(140);
    expect(
      snapshot.ledger.find((entry) => entry.type === 'payment_credit')?.amount
    ).toBe(-60);
  });
});

describe('payments — split credit and direct payment', () => {
  const splitEntries = [
    { amount: 50, method: 'credit' as const },
    { amount: 50, method: 'cash' as const }
  ];

  test('creates credit and cash payments atomically for one invoice', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 50);
    const result = await fx.owner.authed.mutation(api.payments.createSplit, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      entries: splitEntries
    });
    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      patient: await ctx.db.get(fx.patientId),
      payments: await ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect(),
      ledger: await ctx.db
        .query('patientLedger')
        .withIndex('by_patient', (q) => q.eq('patientId', fx.patientId))
        .collect()
    }));

    expect(result.paymentIds).toHaveLength(2);
    expect(snapshot.invoice?.paidAmount).toBe(100);
    expect(snapshot.patient?.balance).toBe(0);
    expect(snapshot.payments.map((p) => p.method).sort()).toEqual([
      'cash',
      'credit'
    ]);
    expect(snapshot.payments.find((p) => p.method === 'credit')?.amount).toBe(
      50
    );
    expect(snapshot.payments.find((p) => p.method === 'cash')?.amount).toBe(50);
    expect(
      snapshot.ledger.find((e) => e.type === 'payment_credit')?.amount
    ).toBe(-50);
  });

  test('rejects split payment when credit exceeds available balance without inserting payments', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 40);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        entries: splitEntries
      }),
      ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE
    );
    const snapshot = await invoicePayState(fx);
    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.patient?.balance).toBe(40);
    expect(snapshot.payments).toHaveLength(0);
  });

  test('rejects split overpayment before inserting payments', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 100);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        entries: [
          { amount: 60, method: 'credit' },
          { amount: 50, method: 'cash' }
        ]
      }),
      ERROR_CODES.INVOICE_OVERPAYMENT
    );
    const snapshot = await invoicePayState(fx);
    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.patient?.balance).toBe(100);
    expect(snapshot.payments).toHaveLength(0);
  });
});

describe('payments — refund flow on invoice delete', () => {
  async function removeInvoice(fx: Fx) {
    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId
    });
  }

  async function deleteSnapshot(fx: Fx, paymentId: Id<'payments'>) {
    return fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      payment: await ctx.db.get(paymentId),
      refunds: await ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect(),
      patient: await ctx.db.get(fx.patientId)
    }));
  }

  test('deleting a fully-paid cash invoice credits the payer balance', async () => {
    const fx = await setupBillableInvoice(100);
    const { paymentId } = await pay(fx, 100);
    await removeInvoice(fx);
    const snapshot = await deleteSnapshot(fx, paymentId);
    expect(snapshot.invoice).toMatchObject({
      status: 'issued',
      totalAmount: 0,
      paidAmount: 0,
      refundedAmount: 100
    });
    expect(snapshot.invoice?.deletedAt).toBeTypeOf('number');
    expect(snapshot.payment?.effectiveAmount).toBe(0);
    expect(snapshot.refunds).toEqual([expect.objectContaining({ amount: 100 })]);
    expect(snapshot.patient?.balance).toBe(100);
  });

  test('deleting a fully-paid credit invoice restores payer balance', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 100);
    const { paymentId } = await pay(fx, 100, 'credit');
    await removeInvoice(fx);
    const snapshot = await deleteSnapshot(fx, paymentId);
    expect(snapshot.payment?.effectiveAmount).toBe(0);
    expect(snapshot.refunds).toEqual([expect.objectContaining({ amount: 100 })]);
    expect(snapshot.patient?.balance).toBe(100);
  });

  test('refunds drain newest payments first when deleting an invoice', async () => {
    const fx = await setupBillableInvoice(100);
    const first = await pay(fx, 40, 'cash', { paidAt: 1_000 });
    const second = await pay(fx, 60, 'cash', { paidAt: 2_000 });
    await removeInvoice(fx);
    const payments = await fx.t.run(async (ctx) => ({
      first: await ctx.db.get(first.paymentId),
      second: await ctx.db.get(second.paymentId)
    }));
    expect(payments.first?.effectiveAmount).toBe(0);
    expect(payments.second?.effectiveAmount).toBe(0);
    const refunds = await fx.t.run(async (ctx) =>
      ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect()
    );
    expect(refunds.map((r) => r.amount).sort()).toEqual([40, 60]);
  });
});
