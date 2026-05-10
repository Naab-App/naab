import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  makeTest
} from './helpers';

interface BillingFixture {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  invoiceId: Id<'invoices'>;
  visitId: Id<'visits'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
}

async function setupBillableInvoice(
  treatmentPrice: number = 200
): Promise<BillingFixture> {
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
    price: treatmentPrice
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

  return { t, clinicId, patientId, invoiceId, visitId, owner };
}

async function seedPatientBalance(
  fx: BillingFixture,
  amount: number
): Promise<void> {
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

describe('payments — input validation', () => {
  test('rejects zero-amount payments with INVALID_PAYMENT_AMOUNT', async () => {
    const fx = await setupBillableInvoice();

    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        amount: 0,
        method: 'cash'
      });
      throw new Error('expected zero-amount payment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }
  });

  test('rejects negative-amount payments with INVALID_PAYMENT_AMOUNT', async () => {
    const fx = await setupBillableInvoice();

    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        amount: -50,
        method: 'cash'
      });
      throw new Error('expected negative-amount payment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }
  });

  test('rejects payments larger than the invoice total with INVOICE_OVERPAYMENT', async () => {
    const fx = await setupBillableInvoice(100);

    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        amount: 200,
        method: 'cash'
      });
      throw new Error('expected overpayment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_OVERPAYMENT);
    }
  });

  test('rejects an additional payment that would tip the invoice over', async () => {
    const fx = await setupBillableInvoice(100);

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 60,
      method: 'cash'
    });
    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        amount: 50,
        method: 'cash'
      });
      throw new Error('expected partial-overpayment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_OVERPAYMENT);
    }
  });

  test('payment exactly matching the remaining balance is accepted', async () => {
    const fx = await setupBillableInvoice(100);

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 60,
      method: 'cash'
    });
    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 40,
      method: 'cash'
    });

    const invoice = await fx.t.run(
      async (ctx) => await ctx.db.get(fx.invoiceId)
    );
    expect(invoice?.paidAmount).toBe(100);
    expect(invoice?.totalAmount).toBe(100);
  });

  test('rejects payment amount update that would exceed the invoice total', async () => {
    const fx = await setupBillableInvoice(100);

    const { paymentId } = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 40,
      method: 'cash'
    });
    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 40,
      method: 'cash'
    });

    try {
      await fx.owner.authed.mutation(api.payments.update, {
        clinicId: fx.clinicId,
        paymentId,
        amount: 70
      });
      throw new Error('expected raised payment to be rejected when it overpays');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_OVERPAYMENT);
    }
  });
});

describe('payments — allowed payer', () => {
  test('rejects create when paidByPatientId is not invoice patient or family head', async () => {
    const fx = await setupBillableInvoice(100);
    const { id: strangerId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Unrelated payer'
      }
    );

    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: strangerId,
        amount: 10,
        method: 'cash'
      });
      throw new Error('expected unrelated payer to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test('rejects createSplit when paidByPatientId is not invoice patient or family head', async () => {
    const fx = await setupBillableInvoice(100);
    const { id: strangerId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Unrelated payer'
      }
    );

    try {
      await fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: strangerId,
        entries: [
          { amount: 50, method: 'cash' },
          { amount: 50, method: 'cash' }
        ]
      });
      throw new Error('expected unrelated payer split to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test('allows payment when paidByPatientId is the family head for a family invoice', async () => {
    const fx = await setupBillableInvoice(100);
    const { id: headPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Head'
      }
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

    try {
      await fx.owner.authed.mutation(api.payments.create, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        amount: 50,
        method: 'credit'
      });
      throw new Error('expected credit payment without balance to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE);
    }
  });

  test('credit payment debits the payer ledger by the payment amount', async () => {
    const fx = await setupBillableInvoice(100);

    await fx.t.run(async (ctx) => {
      await ctx.db.insert('patientLedger', {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        amount: 200,
        balanceAfter: 200,
        type: 'manual_adjustment',
        refType: 'seed',
        refId: 'seed',
        createdBy: fx.owner.userId,
        createdAt: Date.now()
      });
      await ctx.db.patch(fx.patientId, { balance: 200 });
    });

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 60,
      method: 'credit'
    });

    const snapshot = await fx.t.run(async (ctx) => ({
      patient: await ctx.db.get(fx.patientId),
      ledger: await ctx.db
        .query('patientLedger')
        .withIndex('by_patient', (q) => q.eq('patientId', fx.patientId))
        .collect()
    }));

    expect(snapshot.patient?.balance).toBe(140);
    const debit = snapshot.ledger.find(
      (entry) => entry.type === 'payment_credit'
    );
    expect(debit?.amount).toBe(-60);
  });
});

describe('payments — split credit and direct payment', () => {
  test('creates credit and cash payments atomically for one invoice', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 50);

    const result = await fx.owner.authed.mutation(api.payments.createSplit, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      entries: [
        {
          amount: 50,
          method: 'credit'
        },
        {
          amount: 50,
          method: 'cash'
        }
      ]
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
    expect(snapshot.payments.map((payment) => payment.method).sort()).toEqual([
      'cash',
      'credit'
    ]);
    const creditPayment = snapshot.payments.find(
      (payment) => payment.method === 'credit'
    );
    const cashPayment = snapshot.payments.find(
      (payment) => payment.method === 'cash'
    );
    expect(creditPayment?.amount).toBe(50);
    expect(cashPayment?.amount).toBe(50);
    const creditDebit = snapshot.ledger.find(
      (entry) => entry.type === 'payment_credit'
    );
    expect(creditDebit?.amount).toBe(-50);
  });

  test('rejects split payment when credit exceeds available balance without inserting payments', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 40);

    try {
      await fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        entries: [
          {
            amount: 50,
            method: 'credit'
          },
          {
            amount: 50,
            method: 'cash'
          }
        ]
      });
      throw new Error('expected split payment above balance to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE);
    }

    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      patient: await ctx.db.get(fx.patientId),
      payments: await ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect()
    }));

    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.patient?.balance).toBe(40);
    expect(snapshot.payments).toHaveLength(0);
  });

  test('rejects split overpayment before inserting payments', async () => {
    const fx = await setupBillableInvoice(100);
    await seedPatientBalance(fx, 100);

    try {
      await fx.owner.authed.mutation(api.payments.createSplit, {
        clinicId: fx.clinicId,
        invoiceId: fx.invoiceId,
        paidByPatientId: fx.patientId,
        entries: [
          {
            amount: 60,
            method: 'credit'
          },
          {
            amount: 50,
            method: 'cash'
          }
        ]
      });
      throw new Error('expected split overpayment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_OVERPAYMENT);
    }

    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      patient: await ctx.db.get(fx.patientId),
      payments: await ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect()
    }));

    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.patient?.balance).toBe(100);
    expect(snapshot.payments).toHaveLength(0);
  });
});

describe('payments — refund flow on invoice delete', () => {
  test('deleting a fully-paid invoice does not credit the payer by default', async () => {
    const fx = await setupBillableInvoice(100);

    const { paymentId } = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 100,
      method: 'cash'
    });

    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId
    });

    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      payment: await ctx.db.get(paymentId),
      refunds: await ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect(),
      patient: await ctx.db.get(fx.patientId)
    }));

    expect(snapshot.invoice?.status).toBe('issued');
    expect(snapshot.invoice?.deletedAt).toBeTypeOf('number');
    expect(snapshot.invoice?.totalAmount).toBe(0);
    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.invoice?.refundedAmount).toBe(0);
    expect(snapshot.payment?.effectiveAmount).toBe(0);
    expect(snapshot.refunds).toHaveLength(0);
    expect(snapshot.patient?.balance).toBe(0);
  });

  test('deleting a fully-paid invoice can credit the payer when requested', async () => {
    const fx = await setupBillableInvoice(100);

    const { paymentId } = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 100,
      method: 'cash'
    });

    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      transferPaidAmountToBalance: true
    });

    const snapshot = await fx.t.run(async (ctx) => ({
      invoice: await ctx.db.get(fx.invoiceId),
      payment: await ctx.db.get(paymentId),
      refunds: await ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', fx.invoiceId))
        .collect(),
      patient: await ctx.db.get(fx.patientId)
    }));

    expect(snapshot.invoice?.status).toBe('issued');
    expect(snapshot.invoice?.deletedAt).toBeTypeOf('number');
    expect(snapshot.invoice?.totalAmount).toBe(0);
    expect(snapshot.invoice?.paidAmount).toBe(0);
    expect(snapshot.invoice?.refundedAmount).toBe(100);
    expect(snapshot.payment?.effectiveAmount).toBe(0);
    expect(snapshot.refunds).toHaveLength(1);
    expect(snapshot.refunds[0]?.amount).toBe(100);
    expect(snapshot.patient?.balance).toBe(100);
  });

  test('refunds drain newest payments first when deleting an invoice', async () => {
    const fx = await setupBillableInvoice(100);

    const first = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 40,
      method: 'cash',
      paidAt: 1_000
    });
    const second = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 60,
      method: 'cash',
      paidAt: 2_000
    });

    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      transferPaidAmountToBalance: true
    });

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
    expect(refunds.map((refund) => refund.amount).sort()).toEqual([40, 60]);
  });
});

describe('payments — listing', () => {
  test('listForInvoice returns the invoice payments', async () => {
    const fx = await setupBillableInvoice(150);

    const { paymentId } = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 75,
      method: 'cash'
    });

    const payments = await fx.owner.authed.query(api.payments.listForInvoice, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId
    });

    expect(payments).toHaveLength(1);
    expect(payments[0]?._id).toBe(paymentId);
    expect(payments[0]?.amount).toBe(75);
  });

  test('listPageForInvoice returns a paginated page of invoice payments', async () => {
    const fx = await setupBillableInvoice(150);

    await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 25,
      method: 'cash',
      paidAt: 1_000
    });
    const newest = await fx.owner.authed.mutation(api.payments.create, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paidByPatientId: fx.patientId,
      amount: 50,
      method: 'cash',
      paidAt: 2_000
    });

    const payments = await fx.owner.authed.query(api.payments.listPageForInvoice, {
      clinicId: fx.clinicId,
      invoiceId: fx.invoiceId,
      paginationOpts: { numItems: 1, cursor: null }
    });

    expect(payments.page).toHaveLength(1);
    expect(payments.page[0]?._id).toBe(newest.paymentId);
    expect(payments.isDone).toBe(false);
  });
});

describe('patientLedger — access control', () => {
  test('listForPatient rejects a patient from a different clinic', async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: 'other-ledger-owner@example.com',
      name: 'Other Ledger Owner'
    });
    const { clinicId: otherClinicId } = await otherOwner.authed.mutation(
      api.clinics.create,
      {
        name: 'Beta Ledger Clinic',
        slug: 'beta-ledger-clinic'
      }
    );
    const foreignPatientId = await t.run(async (ctx) => {
      const patientId = await ctx.db.insert('patients', {
        clinicId: otherClinicId,
        fullName: 'Foreign Ledger',
        linkCode: `TEST-${Math.random().toString(36).slice(2, 10)}`,
        linkToken: `token-${Math.random().toString(36).slice(2)}`,
        balance: 25,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      await ctx.db.insert('patientLedger', {
        clinicId: otherClinicId,
        patientId,
        amount: 25,
        balanceAfter: 25,
        type: 'manual_adjustment',
        refType: 'seed',
        refId: 'seed',
        createdBy: otherOwner.userId,
        createdAt: Date.now()
      });

      return patientId;
    });

    try {
      await a.owner.authed.query(api.patientLedger.listForPatient, {
        clinicId: a.clinicId,
        patientId: foreignPatientId
      });
      throw new Error('expected cross-clinic ledger lookup to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test('listPageForPatient returns a paginated ledger page', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ledger Patient'
    });

    await t.run(async (ctx) => {
      await ctx.db.insert('patientLedger', {
        clinicId,
        patientId,
        amount: 10,
        balanceAfter: 10,
        type: 'manual_adjustment',
        refType: 'a',
        refId: 'a',
        createdBy: owner.userId,
        createdAt: 1_000
      });
      await ctx.db.insert('patientLedger', {
        clinicId,
        patientId,
        amount: 20,
        balanceAfter: 30,
        type: 'manual_adjustment',
        refType: 'b',
        refId: 'b',
        createdBy: owner.userId,
        createdAt: 2_000
      });
    });

    const ledger = await owner.authed.query(api.patientLedger.listPageForPatient, {
      clinicId,
      patientId,
      paginationOpts: { numItems: 1, cursor: null }
    });

    expect(ledger.page).toHaveLength(1);
    expect(ledger.page[0]?.refId).toBe('b');
    expect(ledger.isDone).toBe(false);
  });
});
