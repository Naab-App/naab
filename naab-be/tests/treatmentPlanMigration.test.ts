import { describe, expect, test } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { bootstrapClinic, makeTest } from './helpers';

const migration = internal['internal/treatmentPlanMigration'];

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

interface LegacyFixture {
  t: T;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  branchId: Id<'branches'>;
  ownerDentistId: Id<'dentists'>;
  treatmentId: Id<'treatments'>;
  owner: Owner;
}

const BILLABLE_SCHEDULED_AT = Date.UTC(2026, 0, 20, 10, 0, 0, 0);

async function buildLegacyFixture(
  treatmentPrice = 100
): Promise<LegacyFixture> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  const { dentistId, branchId } = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) {
      throw new Error('owner member missing');
    }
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
    fullName: 'Legacy Patient'
  });
  const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
    clinicId,
    name: 'Legacy Filling',
    price: treatmentPrice
  });

  return {
    t,
    clinicId,
    patientId,
    branchId,
    ownerDentistId: dentistId,
    treatmentId,
    owner
  };
}

async function insertLegacyTreatmentWithoutScope(
  fx: LegacyFixture
): Promise<Id<'treatments'>> {
  return fx.t.run(async (ctx) => {
    const now = Date.now();
    return ctx.db.insert('treatments', {
      clinicId: fx.clinicId,
      name: 'Legacy Scope Missing',
      price: 80,
      color: '#111111',
      isActive: true,
      createdAt: now,
      updatedAt: now
    });
  });
}

async function insertLegacyPlanWithoutInvoice(fx: LegacyFixture) {
  return fx.t.run(async (ctx) => {
    const now = Date.now();
    const treatmentPlanId = await ctx.db.insert('treatmentPlans', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      title: 'Legacy Plan',
      status: 'active',
      createdAt: now,
      updatedAt: now
    });
    const visitId = await ctx.db.insert('visits', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId,
      status: 'scheduled',
      scheduledAt: BILLABLE_SCHEDULED_AT,
      totalPrice: 100,
      createdAt: now,
      updatedAt: now
    });
    await ctx.db.insert('visitToothTreatments', {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 11,
      catalogPrice: 100,
      effectivePrice: 100,
      createdAt: now,
      updatedAt: now
    });

    return { treatmentPlanId, visitId };
  });
}

async function insertLegacyPlanWithLeftoverVisitInvoice(fx: LegacyFixture) {
  return fx.t.run(async (ctx) => {
    const now = Date.now();
    const treatmentPlanId = await ctx.db.insert('treatmentPlans', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      title: 'Legacy Transfer Plan',
      status: 'active',
      createdAt: now,
      updatedAt: now
    });
    const visitId = await ctx.db.insert('visits', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId,
      status: 'scheduled',
      scheduledAt: BILLABLE_SCHEDULED_AT,
      totalPrice: 100,
      createdAt: now,
      updatedAt: now
    });
    const invoiceId = await ctx.db.insert('invoices', {
      clinicId: fx.clinicId,
      invoiceNumber: 'L001',
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      visitId,
      status: 'issued',
      totalAmount: 100,
      paidAmount: 40,
      refundedAmount: 0,
      issuedAt: now,
      createdAt: now,
      updatedAt: now
    });
    await ctx.db.insert('payments', {
      clinicId: fx.clinicId,
      invoiceId,
      patientId: fx.patientId,
      paidByPatientId: fx.patientId,
      paidByPatientNameSnapshot: 'Legacy Patient',
      amount: 40,
      effectiveAmount: 40,
      method: 'cash',
      paidAt: now,
      createdBy: fx.owner.userId,
      createdAt: now
    });

    return { treatmentPlanId, visitId, invoiceId };
  });
}

async function insertDuplicateInvoiceConflict(fx: LegacyFixture) {
  return fx.t.run(async (ctx) => {
    const now = Date.now();
    const treatmentPlanId = await ctx.db.insert('treatmentPlans', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      title: 'Conflict Plan',
      status: 'active',
      createdAt: now,
      updatedAt: now
    });
    const visitId = await ctx.db.insert('visits', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId,
      status: 'scheduled',
      scheduledAt: BILLABLE_SCHEDULED_AT,
      totalPrice: 100,
      createdAt: now,
      updatedAt: now
    });
    const planInvoiceId = await ctx.db.insert('invoices', {
      clinicId: fx.clinicId,
      invoiceNumber: 'P001',
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      treatmentPlanId,
      status: 'issued',
      totalAmount: 100,
      paidAmount: 0,
      refundedAmount: 0,
      issuedAt: now,
      createdAt: now,
      updatedAt: now
    });
    const visitInvoiceId = await ctx.db.insert('invoices', {
      clinicId: fx.clinicId,
      invoiceNumber: 'V001',
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      visitId,
      status: 'issued',
      totalAmount: 100,
      paidAmount: 0,
      refundedAmount: 0,
      issuedAt: now,
      createdAt: now,
      updatedAt: now
    });

    return { treatmentPlanId, visitId, planInvoiceId, visitInvoiceId };
  });
}

async function insertInvalidInvoiceOwnership(fx: LegacyFixture) {
  return fx.t.run(async (ctx) => {
    const now = Date.now();
    const treatmentPlanId = await ctx.db.insert('treatmentPlans', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      title: 'Invalid Ownership Plan',
      status: 'active',
      createdAt: now,
      updatedAt: now
    });
    const visitId = await ctx.db.insert('visits', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      treatmentPlanId,
      status: 'scheduled',
      scheduledAt: BILLABLE_SCHEDULED_AT,
      totalPrice: 100,
      createdAt: now,
      updatedAt: now
    });
    const invoiceId = await ctx.db.insert('invoices', {
      clinicId: fx.clinicId,
      invoiceNumber: 'X001',
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      visitId,
      treatmentPlanId,
      status: 'issued',
      totalAmount: 100,
      paidAmount: 0,
      refundedAmount: 0,
      issuedAt: now,
      createdAt: now,
      updatedAt: now
    });

    return { treatmentPlanId, visitId, invoiceId };
  });
}

describe('treatment plan migration', () => {
  test('audit reports legacy scope gaps and billing blockers', async () => {
    const fx = await buildLegacyFixture();
    await insertLegacyTreatmentWithoutScope(fx);
    const { treatmentPlanId, visitId } =
      await insertLegacyPlanWithoutInvoice(fx);
    const conflict = await insertDuplicateInvoiceConflict(fx);
    const invalid = await insertInvalidInvoiceOwnership(fx);

    const audit = await fx.t.query(migration.audit, {
      clinicId: fx.clinicId
    });

    expect(audit.counts.treatmentsMissingScope).toBeGreaterThanOrEqual(1);
    expect(audit.counts.visitToothTreatmentsMissingScope).toBeGreaterThanOrEqual(
      1
    );
    expect(audit.counts.visitToothTreatmentsMissingToothNumbers).toBeGreaterThanOrEqual(
      1
    );
    expect(audit.counts.livePlansMissingInvoice).toBeGreaterThanOrEqual(1);
    expect(audit.samples.livePlansMissingInvoice).toContain(treatmentPlanId);
    expect(audit.counts.plansWithDuplicateInvoiceConflict).toBeGreaterThanOrEqual(
      1
    );
    expect(audit.samples.plansWithDuplicateInvoiceConflict).toContain(
      conflict.treatmentPlanId
    );
    expect(audit.counts.invoicesWithInvalidOwnership).toBeGreaterThanOrEqual(1);
    expect(audit.samples.invoicesWithInvalidOwnership).toContain(
      invalid.invoiceId
    );
    expect(audit.counts.planVisitsWithLeftoverVisitInvoice).toBeGreaterThanOrEqual(
      1
    );
    expect(audit.samples.planVisitsWithLeftoverVisitInvoice).toContain(
      conflict.visitId
    );
    expect(audit.blockerCount).toBeGreaterThanOrEqual(2);
    expect(audit.repairableCount).toBeGreaterThan(0);
    expect(visitId).toBeDefined();
  });

  test('repair normalizes legacy scope and creates missing plan invoices without deleting data', async () => {
    const fx = await buildLegacyFixture();
    await insertLegacyTreatmentWithoutScope(fx);
    const { treatmentPlanId, visitId } =
      await insertLegacyPlanWithoutInvoice(fx);

    const beforeCounts = await fx.t.run(async (ctx) => ({
      users: (await ctx.db.query('users').collect()).length,
      clinics: (await ctx.db.query('clinics').collect()).length,
      patients: (await ctx.db.query('patients').collect()).length,
      plans: (await ctx.db.query('treatmentPlans').collect()).length,
      visits: (await ctx.db.query('visits').collect()).length,
      invoices: (await ctx.db.query('invoices').collect()).length,
      payments: (await ctx.db.query('payments').collect()).length
    }));

    const firstRepair = await fx.t.mutation(migration.repair, {
      clinicId: fx.clinicId
    });
    expect(firstRepair.treatmentsScopeUpdated).toBeGreaterThanOrEqual(1);
    expect(firstRepair.visitLinesScopeUpdated).toBeGreaterThanOrEqual(1);
    expect(firstRepair.planInvoicesCreated).toBeGreaterThanOrEqual(1);

    const planInvoice = await fx.t.run(async (ctx) =>
      ctx.db
        .query('invoices')
        .withIndex('by_treatment_plan', (q) =>
          q.eq('treatmentPlanId', treatmentPlanId)
        )
        .unique()
    );
    const visitLine = await fx.t.run(async (ctx) =>
      ctx.db
        .query('visitToothTreatments')
        .withIndex('by_visit', (q) => q.eq('visitId', visitId))
        .unique()
    );
    const legacyTreatment = await fx.t.run(async (ctx) => {
      const rows = await ctx.db
        .query('treatments')
        .withIndex('by_clinic', (q) => q.eq('clinicId', fx.clinicId))
        .collect();
      return rows.find((row) => row.name === 'Legacy Scope Missing');
    });

    expect(planInvoice?.totalAmount).toBe(100);
    expect(visitLine).toMatchObject({
      scope: 'tooth',
      toothNumbers: [11]
    });
    expect(legacyTreatment?.scope).toBe('tooth');

    const secondRepair = await fx.t.mutation(migration.repair, {
      clinicId: fx.clinicId
    });
    expect(secondRepair.treatmentsScopeUpdated).toBe(0);
    expect(secondRepair.visitLinesScopeUpdated).toBe(0);
    expect(secondRepair.planInvoicesCreated).toBe(0);
    expect(secondRepair.visitInvoicesTransferred).toBe(0);

    const afterCounts = await fx.t.run(async (ctx) => ({
      users: (await ctx.db.query('users').collect()).length,
      clinics: (await ctx.db.query('clinics').collect()).length,
      patients: (await ctx.db.query('patients').collect()).length,
      plans: (await ctx.db.query('treatmentPlans').collect()).length,
      visits: (await ctx.db.query('visits').collect()).length,
      invoices: (await ctx.db.query('invoices').collect()).length,
      payments: (await ctx.db.query('payments').collect()).length
    }));

    expect(afterCounts).toMatchObject({
      users: beforeCounts.users,
      clinics: beforeCounts.clinics,
      patients: beforeCounts.patients,
      plans: beforeCounts.plans,
      visits: beforeCounts.visits,
      payments: beforeCounts.payments,
      invoices: beforeCounts.invoices + 1
    });
  });

  test('repair transfers unambiguous leftover visit invoices and preserves payments', async () => {
    const fx = await buildLegacyFixture();
    const { treatmentPlanId, visitId, invoiceId } =
      await insertLegacyPlanWithLeftoverVisitInvoice(fx);

    const repair = await fx.t.mutation(migration.repair, {
      clinicId: fx.clinicId
    });
    expect(repair.visitInvoicesTransferred).toBe(1);

    const invoice = await fx.t.run(async (ctx) => ctx.db.get(invoiceId));
    const paymentCount = await fx.t.run(async (ctx) => {
      const payments = await ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
        .collect();
      return payments.length;
    });

    expect(invoice?.visitId).toBeUndefined();
    expect(invoice?.treatmentPlanId).toBe(treatmentPlanId);
    expect(invoice).toMatchObject({
      totalAmount: 100,
      paidAmount: 40
    });
    expect(paymentCount).toBe(1);

    const audit = await fx.t.query(migration.audit, { clinicId: fx.clinicId });
    expect(audit.counts.planVisitsWithLeftoverVisitInvoice).toBe(0);
    expect(audit.samples.planVisitsWithLeftoverVisitInvoice).not.toContain(
      visitId
    );
  });

  test('repair leaves duplicate invoice conflicts as blockers', async () => {
    const fx = await buildLegacyFixture();
    const conflict = await insertDuplicateInvoiceConflict(fx);

    const repair = await fx.t.mutation(migration.repair, {
      clinicId: fx.clinicId
    });
    expect(repair.visitInvoicesTransferred).toBe(0);
    expect(repair.remainingBlockers.plansWithDuplicateInvoiceConflict).toBe(1);

    const snapshot = await fx.t.run(async (ctx) => ({
      planInvoice: await ctx.db.get(conflict.planInvoiceId),
      visitInvoice: await ctx.db.get(conflict.visitInvoiceId)
    }));

    expect(snapshot.planInvoice?.treatmentPlanId).toBe(conflict.treatmentPlanId);
    expect(snapshot.planInvoice?.visitId).toBeUndefined();
    expect(snapshot.visitInvoice?.visitId).toBe(conflict.visitId);
    expect(snapshot.visitInvoice?.treatmentPlanId).toBeUndefined();
  });

  test('repair leaves invalid invoice ownership rows untouched', async () => {
    const fx = await buildLegacyFixture();
    const invalid = await insertInvalidInvoiceOwnership(fx);

    const repair = await fx.t.mutation(migration.repair, {
      clinicId: fx.clinicId
    });
    expect(repair.remainingBlockers.invoicesWithInvalidOwnership).toBe(1);

    const invoice = await fx.t.run(async (ctx) => ctx.db.get(invalid.invoiceId));
    expect(invoice).toMatchObject({
      visitId: invalid.visitId,
      treatmentPlanId: invalid.treatmentPlanId
    });
  });
});
