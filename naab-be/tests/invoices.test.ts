import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type TestRunCtx = Parameters<Parameters<T['run']>[0]>[0];
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

interface BillingFixture {
  t: T;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  visitId: Id<'visits'>;
  treatmentId: Id<'treatments'>;
  branchId: Id<'branches'>;
  ownerDentistId: Id<'dentists'>;
  owner: Owner;
}

const INVOICE_CODE_RE = /^[0-9A-Z]{4}$/;
const BILLABLE_SCHEDULED_AT = Date.UTC(2026, 0, 20, 10, 0, 0, 0);

async function getOwnerMember(
  ctx: TestRunCtx,
  clinicId: Id<'clinics'>,
  userId: Id<'users'>
) {
  const member = await ctx.db
    .query('clinicMembers')
    .withIndex('by_user_and_clinic', (q) =>
      q.eq('userId', userId).eq('clinicId', clinicId)
    )
    .unique();
  if (!member) throw new Error('owner member missing');
  return member;
}

const invoiceByVisit = (t: T, visitId: Id<'visits'>) =>
  t.run((ctx) =>
    ctx.db
      .query('invoices')
      .withIndex('by_visit', (q) => q.eq('visitId', visitId))
      .unique()
  );

const invoiceByPlan = (t: T, treatmentPlanId: Id<'treatmentPlans'>) =>
  t.run((ctx) =>
    ctx.db
      .query('invoices')
      .withIndex('by_treatment_plan', (q) =>
        q.eq('treatmentPlanId', treatmentPlanId)
      )
      .unique()
  );

const getInvoice = (t: T, invoiceId: Id<'invoices'>) =>
  t.run((ctx) => ctx.db.get(invoiceId));

async function buildBillable(treatmentPrice = 100): Promise<BillingFixture> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  const { dentistId, branchId } = await t.run(async (ctx) => {
    const member = await getOwnerMember(ctx, clinicId, owner.userId);
    const now = Date.now();
    return {
      dentistId: await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#1234',
        commissionRate: 0,
        createdAt: now,
        updatedAt: now
      }),
      branchId: await ctx.db.insert('branches', {
        clinicId,
        name: 'Main',
        code: 'MAIN',
        isMain: true,
        createdAt: now,
        updatedAt: now
      })
    };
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
    dentistId,
    branchId,
    scheduledAt: BILLABLE_SCHEDULED_AT,
    status: 'scheduled'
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
    branchId,
    ownerDentistId: dentistId,
    owner
  };
}

async function createVisitInvoice(
  fx: BillingFixture,
  visitId: Id<'visits'> = fx.visitId
) {
  return fx.owner.authed.mutation(api.invoices.create, {
    clinicId: fx.clinicId,
    visitId
  });
}

async function createPlanInvoice(
  fx: BillingFixture,
  treatmentPlanId: Id<'treatmentPlans'>
) {
  return fx.owner.authed.mutation(api.invoices.create, {
    clinicId: fx.clinicId,
    treatmentPlanId
  });
}

async function createTreatmentPlan(
  fx: BillingFixture,
  overrides?: { baseVisitId?: Id<'visits'> }
) {
  return fx.owner.authed.mutation(api.treatmentPlans.create, {
    clinicId: fx.clinicId,
    patientId: fx.patientId,
    dentistId: fx.ownerDentistId,
    ...overrides
  });
}

async function createVisitWithTreatment(
  fx: BillingFixture,
  toothNumber: number,
  opts?: {
    branchId?: Id<'branches'>;
    treatmentPlanId?: Id<'treatmentPlans'>;
    priceOverride?: number;
    visitId?: Id<'visits'>;
  }
) {
  const visitId =
    opts?.visitId ??
    (
      await fx.owner.authed.mutation(api.visits.create, {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: opts?.branchId ?? fx.branchId,
        scheduledAt: BILLABLE_SCHEDULED_AT,
        status: 'scheduled',
        ...(opts?.treatmentPlanId
          ? { treatmentPlanId: opts.treatmentPlanId }
          : {})
      })
    ).visitId;
  await fx.owner.authed.mutation(api.visits.addToothTreatment, {
    clinicId: fx.clinicId,
    visitId,
    treatmentId: fx.treatmentId,
    toothNumber,
    ...(opts?.priceOverride !== undefined
      ? { priceOverride: opts.priceOverride }
      : {})
  });
  return visitId;
}

async function attachPatientToFamilyHead(fx: BillingFixture) {
  const { id: headPatientId } = await fx.owner.authed.mutation(
    api.patients.create,
    { clinicId: fx.clinicId, fullName: 'Family Head' }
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
  return { headPatientId, familyId };
}

async function seedPatientBalance(
  fx: BillingFixture,
  patientId: Id<'patients'>,
  amount: number
) {
  await fx.t.run(async (ctx) => {
    await ctx.db.insert('patientLedger', {
      clinicId: fx.clinicId,
      patientId,
      amount,
      balanceAfter: amount,
      type: 'manual_adjustment',
      refType: 'seed',
      refId: 'seed',
      createdBy: fx.owner.userId,
      createdAt: Date.now()
    });
    await ctx.db.patch(patientId, { balance: amount });
  });
}

describe('invoices — create', () => {
  test('create assigns unique 4-character alphanumeric invoice codes per clinic', async () => {
    const fx = await buildBillable();
    const { invoiceId: first } = await createVisitInvoice(fx);
    const secondVisitId = await createVisitWithTreatment(fx, 12);
    const { invoiceId: second } = await createVisitInvoice(fx, secondVisitId);
    const snapshot = await fx.t.run(async (ctx) => ({
      first: await ctx.db.get(first),
      second: await ctx.db.get(second)
    }));

    expect(snapshot.first?.invoiceNumber).toMatch(INVOICE_CODE_RE);
    expect(snapshot.second?.invoiceNumber).toMatch(INVOICE_CODE_RE);
    expect(snapshot.first?.invoiceNumber).not.toBe(
      snapshot.second?.invoiceNumber
    );
  });

  test('create is idempotent for an already invoiced visit', async () => {
    const fx = await buildBillable();
    const first = await createVisitInvoice(fx);
    const second = await createVisitInvoice(fx);
    expect(second.invoiceId).toBe(first.invoiceId);
  });

  test('creating a visit automatically creates its invoice', async () => {
    const fx = await buildBillable();
    expect((await invoiceByVisit(fx.t, fx.visitId))?.totalAmount).toBe(100);
  });

  test('read model exposes the invoice visit branch', async () => {
    const fx = await buildBillable();
    const invoice = await invoiceByVisit(fx.t, fx.visitId);
    if (!invoice) throw new Error('invoice missing');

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

  test('listDetailedPage rejects a patient from another clinic', async () => {
    const fx = await buildBillable();
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    const otherPatientId = await t2.run((ctx) =>
      ctx.db.insert('patients', {
        clinicId: other.clinicId,
        fullName: 'Foreign Patient',
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );

    await expectRejectedWithCode(
      fx.owner.authed.query(api.invoices.listDetailedPage, {
        clinicId: fx.clinicId,
        patientId: otherPatientId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('list page returns lightweight rows while detail hydrates invoice lines', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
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
    const northBranchId = await fx.t.run((ctx) =>
      ctx.db.insert('branches', {
        clinicId: fx.clinicId,
        name: 'North',
        code: 'NORTH',
        isMain: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );
    const { treatmentPlanId } = await createTreatmentPlan(fx);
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
      branchId: northBranchId,
      treatmentPlanId
    });
    const invoice = await invoiceByPlan(fx.t, treatmentPlanId);
    if (!invoice) throw new Error('invoice missing');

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
    const fx = await buildBillable();
    await createVisitWithTreatment(fx, 12, {
      visitId: fx.visitId,
      priceOverride: 175
    });
    const { invoiceId } = await createVisitInvoice(fx);
    const invoice = await fx.owner.authed.query(api.invoices.getDetailed, {
      clinicId: fx.clinicId,
      invoiceId
    });

    expect(invoice.totalAmount).toBe('275');
    expect(invoice.treatments).toHaveLength(1);
    expect(invoice.treatments[0]).toMatchObject({
      id: fx.treatmentId,
      treatmentName: 'Filling',
      effectivePrice: '275',
      quantity: 2,
      scope: 'tooth',
      toothNumbers: [11, 12],
      placements: [
        {
          scope: 'tooth',
          toothNumber: 11,
          toothNumbers: [11]
        },
        {
          scope: 'tooth',
          toothNumber: 12,
          toothNumbers: [12]
        }
      ]
    });
  });

  test('rejects creating an invoice with neither visitId nor treatmentPlanId', async () => {
    const fx = await buildBillable();
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.invoices.create, {
        clinicId: fx.clinicId
      }),
      ERROR_CODES.INVOICE_XOR_VIOLATION
    );
  });

  test('rejects creating an invoice with both visitId and treatmentPlanId', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.invoices.create, {
        clinicId: fx.clinicId,
        visitId: fx.visitId,
        treatmentPlanId
      }),
      ERROR_CODES.INVOICE_XOR_VIOLATION
    );
  });

  test('rejects invoicing a visit that already belongs to a treatment plan', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    await expectRejectedWithCode(
      createVisitInvoice(fx, visitId),
      ERROR_CODES.INVOICE_VISIT_IN_PLAN
    );
  });
});

describe('invoices — create / remove', () => {
  test('create stamps issued status and issuedAt', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    const invoice = await getInvoice(fx.t, invoiceId);
    expect(invoice?.status).toBe('issued');
    expect(invoice?.issuedAt).toBeTypeOf('number');
  });

  test('remove soft-deletes an unpaid issued invoice', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    await fx.owner.authed.mutation(api.invoices.remove, {
      clinicId: fx.clinicId,
      invoiceId
    });
    const invoice = await getInvoice(fx.t, invoiceId);
    expect(invoice?.status).toBe('issued');
    expect(invoice?.deletedAt).toBeTypeOf('number');
  });

  test('deleting a standalone visit hard-deletes its invoice', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    await fx.owner.authed.mutation(api.visits.remove, {
      clinicId: fx.clinicId,
      visitId: fx.visitId
    });
    expect(await getInvoice(fx.t, invoiceId)).toBeNull();
  });

  test('deleting a treatment plan hard-deletes its invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    const { invoiceId } = await createPlanInvoice(fx, treatmentPlanId);
    await fx.owner.authed.mutation(api.treatmentPlans.remove, {
      clinicId: fx.clinicId,
      treatmentPlanId
    });
    expect(await getInvoice(fx.t, invoiceId)).toBeNull();
  });

  test('deleting the last treatment plan visit soft-deletes the plan invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId
    });
    const { invoiceId } = await createPlanInvoice(fx, treatmentPlanId);
    await fx.owner.authed.mutation(api.visits.remove, {
      clinicId: fx.clinicId,
      visitId
    });
    expect((await getInvoice(fx.t, invoiceId))?.deletedAt).toBeTypeOf('number');
  });
});

describe('invoices - billing patient', () => {
  test('defaults family invoices to the invoice patient and can switch to the family head', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    const { headPatientId } = await attachPatientToFamilyHead(fx);

    const defaultInvoice = await fx.owner.authed.query(
      api.invoices.getDetailed,
      { clinicId: fx.clinicId, invoiceId }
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
    expect((await getInvoice(fx.t, invoiceId))?.billingPatientId).toBeUndefined();
  });

  test('billingPatient.availableBalance reflects the effective payer', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    const { headPatientId } = await attachPatientToFamilyHead(fx);
    await seedPatientBalance(fx, headPatientId, 500);
    await seedPatientBalance(fx, fx.patientId, 80);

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
    const { invoiceId } = await createVisitInvoice(fx);
    const { familyId } = await attachPatientToFamilyHead(fx);
    const { id: memberPatientId } = await fx.owner.authed.mutation(
      api.patients.create,
      {
        clinicId: fx.clinicId,
        fullName: 'Family Member',
        familyId
      }
    );
    await expectRejectedWithCode(
      () =>
        fx.owner.authed.mutation(api.invoices.updateBillingPatient, {
          clinicId: fx.clinicId,
          invoiceId,
          billingPatientId: memberPatientId
        }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });
});

describe('invoices — recompute on plan visit changes', () => {
  test('creating a treatment plan automatically creates its invoice', async () => {
    const fx = await buildBillable();
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    expect((await invoiceByPlan(fx.t, treatmentPlanId))?.totalAmount).toBe(0);
  });

  test('creating a treatment plan from a visit transfers the visit invoice', async () => {
    const fx = await buildBillable();
    const originalInvoice = await invoiceByVisit(fx.t, fx.visitId);
    const { treatmentPlanId } = await createTreatmentPlan(fx, {
      baseVisitId: fx.visitId
    });
    const transferred = await getInvoice(fx.t, originalInvoice!._id);
    expect(transferred?.visitId).toBeUndefined();
    expect(transferred?.treatmentPlanId).toBe(treatmentPlanId);
    expect(transferred?.totalAmount).toBe(100);
  });

  test('plan-scoped invoice totals are the sum of all live plan visits', async () => {
    const fx = await buildBillable(50);
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    const v1 = await createVisitWithTreatment(fx, 11, { treatmentPlanId });
    await createVisitWithTreatment(fx, 12, { treatmentPlanId });
    const { invoiceId } = await createPlanInvoice(fx, treatmentPlanId);

    expect((await getInvoice(fx.t, invoiceId))?.totalAmount).toBe(100);
    await createVisitWithTreatment(fx, 21, {
      visitId: v1,
      treatmentPlanId
    });
    expect((await getInvoice(fx.t, invoiceId))?.totalAmount).toBe(150);
  });

  test('draft visit treatments do not bill until scheduled', async () => {
    const fx = await buildBillable(100);
    const scheduledAt = Date.now() + 60 * 60 * 1000;
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      status: 'draft'
    });

    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12
    });

    expect((await invoiceByVisit(fx.t, visitId))?.totalAmount).toBe(0);

    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId,
      scheduledAt
    });

    expect((await invoiceByVisit(fx.t, visitId))?.totalAmount).toBe(100);
  });

  test('cancelling a plan visit drops its contribution from the invoice total', async () => {
    const fx = await buildBillable(75);
    const { treatmentPlanId } = await createTreatmentPlan(fx);
    await createVisitWithTreatment(fx, 11, { treatmentPlanId });
    const b = await createVisitWithTreatment(fx, 12, { treatmentPlanId });
    const { invoiceId } = await createPlanInvoice(fx, treatmentPlanId);

    expect((await getInvoice(fx.t, invoiceId))?.totalAmount).toBe(150);
    await fx.owner.authed.mutation(api.visits.update, {
      clinicId: fx.clinicId,
      visitId: b,
      status: 'cancelled'
    });
    expect((await getInvoice(fx.t, invoiceId))?.totalAmount).toBe(75);
  });
});

describe('invoices — scoped read access', () => {
  async function createScopedReadDentist(
    fx: BillingFixture,
    email: string,
    permissionNames: string[]
  ) {
    const user = await createAuthedUser(fx.t, {
      email,
      name: email.split('@')[0] ?? 'Dentist'
    });
    const roleId = await getSystemRoleId(fx.t, 'dentist');
    const { memberId } = await fx.t.run(async (ctx) => {
      await ctx.db.patch(user.userId, { activeClinicId: fx.clinicId });
      const memberId = await ctx.db.insert('clinicMembers', {
        userId: user.userId,
        clinicId: fx.clinicId,
        roleId,
        status: 'active',
        joinedAt: Date.now()
      });
      await ctx.db.insert('dentists', {
        memberId,
        color: '#987654',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      return { memberId };
    });
    await fx.owner.authed.mutation(api.memberPermissions.setMember, {
      clinicId: fx.clinicId,
      memberId,
      permissionNames
    });

    return user;
  }

  test('getDetailed returns INVOICE_NOT_FOUND for another dentist invoice in clinic', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    const reader = await createScopedReadDentist(fx, 'invoice-read-own@example.com', [
      PERMISSIONS.MY_INVOICES_READ
    ]);

    await expectRejectedWithCode(
      reader.authed.query(api.invoices.getDetailed, {
        clinicId: fx.clinicId,
        invoiceId
      }),
      ERROR_CODES.INVOICE_NOT_FOUND
    );
  });

  test('getDetailed returns INSUFFICIENT_PERMISSIONS without invoice read permission', async () => {
    const fx = await buildBillable();
    const { invoiceId } = await createVisitInvoice(fx);
    const reader = await createScopedReadDentist(fx, 'invoice-read-none@example.com', [
      PERMISSIONS.PATIENTS_READ
    ]);

    await expectRejectedWithCode(
      reader.authed.query(api.invoices.getDetailed, {
        clinicId: fx.clinicId,
        invoiceId
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });
});
