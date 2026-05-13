import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectAppErrorCode, makeTest } from './helpers';

interface BillingFixture {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  visitId: Id<'visits'>;
  treatmentId: Id<'treatments'>;
  branchId: Id<'branches'>;
  ownerDentistId: Id<'dentists'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
}

async function buildBillable(treatmentPrice = 100): Promise<BillingFixture> {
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
      color: '#1234',
      commissionRate: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    const branchId = await ctx.db.insert('branches', {
      clinicId,
      name: 'Main',
      code: 'MAIN',
      isMain: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return { dentistId, branchId };
  });

  const { id: patientId } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName: 'Pat Ient'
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

  return {
    t,
    clinicId,
    patientId,
    visitId,
    treatmentId,
    branchId: setup.branchId,
    ownerDentistId: setup.dentistId,
    owner
  };
}

describe('invoices — create', () => {
  test('create assigns unique 4-character alphanumeric invoice codes per clinic', async () => {
    const fx = await buildBillable();
    const { invoiceId: first } = await fx.owner.authed.mutation(
      api.invoices.create,
      {
        clinicId: fx.clinicId,
        visitId: fx.visitId
      }
    );

    const secondVisit = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: secondVisit.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12
    });
    const { invoiceId: second } = await fx.owner.authed.mutation(
      api.invoices.create,
      {
        clinicId: fx.clinicId,
        visitId: secondVisit.visitId
      }
    );

    const snapshot = await fx.t.run(async (ctx) => ({
      first: await ctx.db.get(first),
      second: await ctx.db.get(second)
    }));

    const codeRe = /^[0-9A-Z]{4}$/;
    expect(snapshot.first?.invoiceNumber).toMatch(codeRe);
    expect(snapshot.second?.invoiceNumber).toMatch(codeRe);
    expect(snapshot.first?.invoiceNumber).not.toBe(
      snapshot.second?.invoiceNumber
    );
  });

  test('create is idempotent for an already invoiced visit', async () => {
    const fx = await buildBillable();
    const first = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    const second = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    expect(second.invoiceId).toBe(first.invoiceId);
  });

  test('creating a visit automatically creates its invoice', async () => {
    const fx = await buildBillable();
    const invoice = await fx.t.run(
      async (ctx) =>
        await ctx.db
          .query('invoices')
          .withIndex('by_visit', (q) => q.eq('visitId', fx.visitId))
          .unique()
    );

    expect(invoice?.totalAmount).toBe(100);
  });

  test('read model exposes the invoice visit branch', async () => {
    const fx = await buildBillable();
    const invoice = await fx.t.run(
      async (ctx) =>
        await ctx.db
          .query('invoices')
          .withIndex('by_visit', (q) => q.eq('visitId', fx.visitId))
          .unique()
    );
    if (!invoice) {
      throw new Error('invoice missing');
    }

    const detailed = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId: invoice._id
    });
    const listed = await fx.owner.authed.query(api.invoices.listDetailedPage, {
      clinicId: fx.clinicId,
      sortBy: 'branchName',
      sortOrder: 'asc'
    });

    expect(detailed.branchName).toBe('Main');
    expect(detailed.visitDetails?.branchName).toBe('Main');
    expect(detailed.visits[0]?.branchName).toBe('Main');
    expect(listed.data.find((row) => row.id === invoice._id)?.branchName).toBe(
      'Main'
    );
  });

  test('list page returns lightweight rows while detail hydrates invoice lines', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    const listed = await fx.owner.authed.query(api.invoices.listDetailedPage, {
      clinicId: fx.clinicId
    });
    const row = listed.data.find((item) => item.id === invoiceId);
    const detailed = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId
    });

    expect(row?.hasTreatments).toBe(true);
    expect(row?.treatmentCount).toBe(1);
    expect(row?.treatments).toEqual([]);
    expect(row?.payments).toEqual([]);
    expect(detailed.treatments).toHaveLength(1);
  });

  test('read model shows Multiple when a plan invoice spans branches', async () => {
    const fx = await buildBillable();
    const secondBranchId = await fx.t.run(async (ctx) =>
      ctx.db.insert('branches', {
        clinicId: fx.clinicId,
        name: 'North',
        code: 'NORTH',
        isMain: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: secondBranchId,
      treatmentPlanId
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

    const detailed = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId: invoice._id
    });

    expect(detailed.branchName).toBe('Multiple');
    expect(detailed.visits.map((visit) => visit.branchName).sort()).toEqual([
      'Main',
      'North'
    ]);
  });

  test('invoice treatment rows merge repeated treatments and sum custom prices', async () => {
    const fx = await buildBillable(100);
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: fx.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12,
      priceOverride: 175
    });
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    const invoice = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId
    });

    expect(invoice.totalAmount).toBe('275');
    expect(invoice.treatments).toHaveLength(1);
    expect(invoice.treatments[0]).toMatchObject({
      id: fx.treatmentId,
      treatmentName: 'Filling',
      effectivePrice: '275'
    });
  });

  test('rejects creating an invoice with neither visitId nor treatmentPlanId', async () => {
    const fx = await buildBillable();

    try {
      await fx.owner.authed.mutation(api.invoices.create, {
        clinicId: fx.clinicId
      });
      throw new Error('expected XOR rejection');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_XOR_VIOLATION);
    }
  });

  test('rejects creating an invoice with both visitId and treatmentPlanId', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );

    try {
      await fx.owner.authed.mutation(api.invoices.create, {
        clinicId: fx.clinicId,
        visitId: fx.visitId,
        treatmentPlanId
      });
      throw new Error('expected XOR rejection');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_XOR_VIOLATION);
    }
  });

  test('rejects invoicing a visit that already belongs to a treatment plan', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const childVisit = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });

    try {
      await fx.owner.authed.mutation(api.invoices.create, {
        clinicId: fx.clinicId,
        visitId: childVisit.visitId
      });
      throw new Error('expected visit-in-plan rejection');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVOICE_VISIT_IN_PLAN);
    }
  });
});

describe('invoices — create / remove', () => {
  test('create stamps issued status and issuedAt', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice?.status).toBe('issued');
    expect(invoice?.issuedAt).toBeTypeOf('number');
  });

  test('remove soft-deletes an unpaid issued invoice', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice?.status).toBe('issued');
    expect(invoice?.deletedAt).toBeTypeOf('number');
  });

  test('deleting a standalone visit hard-deletes its invoice', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    await fx.owner.authed.mutation(api.visits.remove, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice).toBeNull();
  });

  test('deleting a treatment plan hard-deletes its invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });
    await fx.owner.authed.mutation(api.treatmentPlans.remove, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice).toBeNull();
  });

  test('deleting the last treatment plan visit soft-deletes the plan invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });

    await fx.owner.authed.mutation(api.visits.remove, {
      clinicId: fx.clinicId,
      visitId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice?.deletedAt).toBeTypeOf('number');
  });
});

describe('invoices - billing patient', () => {
  test('defaults family invoices to the invoice patient and can switch to the family head', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    const { id: headPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Head'
      }
    );
    const { familyId } = await fx.owner.authed.mutation(api.families.create, {
      clinicId: fx.clinicId,
      name: 'Billing Family',
      headPatientId
    });
    await fx.owner.authed.mutation(api.patients.update, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      familyId
    });

    const defaultInvoice = await fx.owner.authed.query(
      api.invoices.getDetailed,
      {
        clinicId: fx.clinicId,
        invoiceId
      }
    );

    expect(defaultInvoice.patient.id).toBe(fx.patientId);
    expect(defaultInvoice.familyHeadPatient?.id).toBe(headPatientId);
    expect(defaultInvoice.billingPatient.id).toBe(fx.patientId);
    expect(defaultInvoice.billingPatientOverrideId).toBeNull();

    const billedToHead = await fx.owner.authed.mutation(
      api.invoices.updateBillingPatient,
      {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: headPatientId
      }
    );

    expect(billedToHead.billingPatient.id).toBe(headPatientId);
    expect(billedToHead.billingPatientOverrideId).toBe(headPatientId);

    const explicitPatient = await fx.owner.authed.mutation(
      api.invoices.updateBillingPatient,
      {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: fx.patientId
      }
    );

    expect(explicitPatient.billingPatient.id).toBe(fx.patientId);
    expect(explicitPatient.billingPatientOverrideId).toBe(fx.patientId);

    const restored = await fx.owner.authed.mutation(
      api.invoices.updateBillingPatient,
      {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: null
      }
    );

    expect(restored.billingPatient.id).toBe(fx.patientId);
    expect(restored.billingPatientOverrideId).toBeNull();

    const storedInvoice = await fx.t.run(
      async (ctx) => await ctx.db.get(invoiceId)
    );
    expect(storedInvoice?.billingPatientId).toBeUndefined();
  });

  test('billingPatient.availableBalance reflects the effective payer', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    const { id: headPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Head'
      }
    );
    const { familyId } = await fx.owner.authed.mutation(api.families.create, {
      clinicId: fx.clinicId,
      name: 'Billing Family',
      headPatientId
    });
    await fx.owner.authed.mutation(api.patients.update, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      familyId
    });

    await fx.t.run(async (ctx) => {
      await ctx.db.insert('patientLedger', {
        clinicId: fx.clinicId,
        patientId: headPatientId,
        amount: 500,
        balanceAfter: 500,
        type: 'manual_adjustment',
        refType: 'seed',
        refId: 'seed',
        createdBy: fx.owner.userId,
        createdAt: Date.now()
      });
      await ctx.db.patch(headPatientId, { balance: 500 });
      await ctx.db.insert('patientLedger', {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        amount: 80,
        balanceAfter: 80,
        type: 'manual_adjustment',
        refType: 'seed',
        refId: 'seed',
        createdBy: fx.owner.userId,
        createdAt: Date.now()
      });
      await ctx.db.patch(fx.patientId, { balance: 80 });
    });

    const defaultInvoice = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId
    });

    expect(defaultInvoice.billingPatient.id).toBe(fx.patientId);
    expect(defaultInvoice.billingPatient.availableBalance).toBe(80);

    const billedToHead = await fx.owner.authed.mutation(
      api.invoices.updateBillingPatient,
      {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: headPatientId
      }
    );

    expect(billedToHead.billingPatient.id).toBe(headPatientId);
    expect(billedToHead.billingPatient.availableBalance).toBe(500);

    const overridden = await fx.owner.authed.mutation(
      api.invoices.updateBillingPatient,
      {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: fx.patientId
      }
    );

    expect(overridden.billingPatient.id).toBe(fx.patientId);
    expect(overridden.billingPatient.availableBalance).toBe(80);
  });

  test('rejects assigning invoice billing to a family member who is not the head', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    const { id: headPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Head'
      }
    );
    const { familyId } = await fx.owner.authed.mutation(api.families.create, {
      clinicId: fx.clinicId,
      name: 'Billing Family',
      headPatientId
    });
    await fx.owner.authed.mutation(api.patients.update, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      familyId
    });
    const { id: memberPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Member',
        familyId
      }
    );

    try {
      await fx.owner.authed.mutation(api.invoices.updateBillingPatient, {
        clinicId: fx.clinicId,
        invoiceId,
        billingPatientId: memberPatientId
      });
      throw new Error('expected non-head billing patient rejection');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });
});

describe('invoices — recompute on plan visit changes', () => {
  test('creating a treatment plan automatically creates its invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const invoice = await fx.t.run(
      async (ctx) =>
        await ctx.db
          .query('invoices')
          .withIndex('by_treatment_plan', (q) =>
            q.eq('treatmentPlanId', treatmentPlanId)
          )
          .unique()
    );

    expect(invoice?.totalAmount).toBe(0);
  });

  test('creating a treatment plan from a visit transfers the visit invoice', async () => {
    const fx = await buildBillable();
    const originalInvoice = await fx.t.run(
      async (ctx) =>
        await ctx.db
          .query('invoices')
          .withIndex('by_visit', (q) => q.eq('visitId', fx.visitId))
          .unique()
    );
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        baseVisitId: fx.visitId
      }
    );
    const transferred = await fx.t.run(
      async (ctx) => await ctx.db.get(originalInvoice!._id)
    );

    expect(transferred?.visitId).toBeUndefined();
    expect(transferred?.treatmentPlanId).toBe(treatmentPlanId);
    expect(transferred?.totalAmount).toBe(100);
  });

  test('plan-scoped invoice totals are the sum of all live plan visits', async () => {
    const fx = await buildBillable(50);
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const v1 = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    const v2 = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: v1.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 11
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: v2.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12
    });

    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });

    const invoice = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(invoice?.totalAmount).toBe(100);

    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: v1.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 21
    });
    const updated = await fx.t.run(async (ctx) => await ctx.db.get(invoiceId));
    expect(updated?.totalAmount).toBe(150);
  });

  test('cancelling a plan visit drops its contribution from the invoice total', async () => {
    const fx = await buildBillable(75);
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId
      }
    );
    const a = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    const b = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: a.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 11
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId: b.visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12
    });

    const { invoiceId } = await fx.owner.authed.mutation(api.invoices.create, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });
    expect(
      (await fx.t.run(async (ctx) => await ctx.db.get(invoiceId)))?.totalAmount
    ).toBe(150);

    await fx.owner.authed.mutation(api.visits.updateStatus, {
      clinicId: fx.clinicId,
      visitId: b.visitId,
      status: 'cancelled'
    });
    expect(
      (await fx.t.run(async (ctx) => await ctx.db.get(invoiceId)))?.totalAmount
    ).toBe(75);
  });
});
