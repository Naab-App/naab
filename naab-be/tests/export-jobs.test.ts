import * as XLSX from 'xlsx';
import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { PERMISSIONS, SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  getSystemRoleId,
  makeTest
} from './helpers';

async function readExportText(
  t: ReturnType<typeof makeTest>,
  exportJobId: Id<'exportJobs'>
): Promise<string> {
  return await t.run(async (ctx) => {
    const job = await ctx.db.get(exportJobId);
    if (!job?.storageId) {
      throw new Error('export storage missing');
    }
    const blob = await ctx.storage.get(job.storageId);
    if (!blob) {
      throw new Error('export blob missing');
    }

    return await blob.text();
  });
}

async function readExportBytes(
  t: ReturnType<typeof makeTest>,
  exportJobId: Id<'exportJobs'>
): Promise<Uint8Array> {
  const bytes = await t.run(async (ctx) => {
    const job = await ctx.db.get(exportJobId);
    if (!job?.storageId) {
      throw new Error('export storage missing');
    }
    const blob = await ctx.storage.get(job.storageId);
    if (!blob) {
      throw new Error('export blob missing');
    }

    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });

  return Uint8Array.from(bytes);
}

async function setupBillableInvoice(
  t: ReturnType<typeof makeTest>,
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'],
  clinicId: Id<'clinics'>,
  treatmentPrice: number = 200,
  options?: { branchPublicId?: string }
) {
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
      ...(options?.branchPublicId ? { publicId: options.branchPublicId } : {}),
      name: 'Main Branch',
      code: 'MAIN',
      isMain: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    return { branchId, dentistId };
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

  return { invoiceId, patientId, branchId: setup.branchId };
}

describe('exports', () => {
  test('list returns the jobs for the clinic newest first', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'payments',
      format: 'csv',
      duration: 'all_time'
    });
    const second = await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'invoices',
      format: 'xlsx',
      duration: 'last_month'
    });

    const jobs = await owner.authed.query(api.exports.list, {
      clinicId,
      limit: 1
    });

    expect(jobs.data).toHaveLength(1);
    expect(jobs.data[0]?.id).toBe(second.id);
    expect(jobs.meta.hasNextPage).toBe(true);
    expect(jobs.meta.total).toBe(2);
  });

  test('create allows a third job in a row for the same member', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'payments',
      format: 'csv',
      duration: 'all_time'
    });
    await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'payments',
      format: 'csv',
      duration: 'all_time'
    });

    const third = await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'payments',
      format: 'csv',
      duration: 'all_time'
    });

    expect(third.id).toBeDefined();
  });

  test('cancel flips a pending job to cancelled for its creator', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'expenses',
      format: 'csv',
      duration: 'all_time'
    });

    const cancelled = await owner.authed.mutation(api.exports.cancel, {
      clinicId,
      exportJobId: created.id
    });

    expect(cancelled.status).toBe('cancelled');
  });

  test('processing jobs are exposed as pending in reports', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const exportJobId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'csv',
        status: 'processing',
        duration: 'all_time',
        startedAt: timestamp,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    const detail = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId
    });
    const pendingJobs = await owner.authed.query(api.exports.list, {
      clinicId,
      status: 'pending'
    });

    expect(detail.status).toBe('pending');
    expect(pendingJobs.data.some((job) => job.id === exportJobId)).toBe(true);
    expect(
      pendingJobs.data.find((job) => job.id === exportJobId)?.status
    ).toBe('pending');
  });

  test('processExportJob completes a csv export and exposes a download url', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await t.run(async (ctx) => {
      const createdAt = Date.now();
      const expenseId = await ctx.db.insert('expenses', {
        clinicId,
        category: 'other',
        title: 'Office supplies',
        notes: 'April restock',
        totalAmount: 45,
        createdAt,
        updatedAt: createdAt
      });
      await ctx.db.insert('expenseItems', {
        clinicId,
        expenseId,
        description: 'Gloves',
        quantity: 3,
        unitCost: 15,
        totalCost: 45,
        createdAt,
        updatedAt: createdAt
      });
    });

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const completed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });
    const download = await owner.authed.query(api.exports.getDownloadUrl, {
      clinicId,
      exportJobId: createdId
    });

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(completed.fileName).toMatch(/\.csv$/);
    expect(completed.fileSizeBytes).toBeGreaterThan(0);
    expect(download.fileName).toBe(completed.fileName);
    expect(download.url).toBeTruthy();

    const csv = await readExportText(t, createdId);

    expect(csv).toContain('Expense ID,Title,Category,Branch,Expense Total');
    expect(csv).toContain('Office supplies');
    expect(csv).toContain('Gloves');
    expect(csv).toContain('45');
  });

  test('processExportJob exports invoice rows with real invoice data', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { invoiceId } = await setupBillableInvoice(t, owner, clinicId, 250);

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'invoices',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const completed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });
    const csv = await readExportText(t, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(csv).toContain('Invoice ID,Invoice Number,Title,Status,Patient');
    expect(csv).toContain(invoiceId);
    expect(csv).toContain('Payer Patient');
    expect(csv).toContain('250');
  });

  test('processExportJob exports payment rows with real payment data', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { invoiceId, patientId } = await setupBillableInvoice(
      t,
      owner,
      clinicId
    );

    await owner.authed.mutation(api.payments.create, {
      clinicId,
      invoiceId,
      paidByPatientId: patientId,
      amount: 125,
      method: 'cash',
      notes: 'Deposit payment',
      paidAt: 1_700_000_000_000
    });

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'payments',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const completed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });
    const csv = await readExportText(t, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(csv).toContain(
      'Payment ID,Payment Number,Invoice Number,Patient,Paid By'
    );
    expect(csv).toContain('Payer Patient');
    expect(csv).toContain('Deposit payment');
    expect(csv).toContain('125');
  });

  test('processExportJob exports branch-filtered payment rows for public branch ids', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { invoiceId, patientId, branchId } = await setupBillableInvoice(
      t,
      owner,
      clinicId,
      200,
      { branchPublicId: 'public-main-branch' }
    );

    await owner.authed.mutation(api.payments.create, {
      clinicId,
      invoiceId,
      paidByPatientId: patientId,
      amount: 75,
      method: 'cash',
      notes: 'Branch scoped payment',
      paidAt: 1_700_000_000_000
    });

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'payments',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        branchId,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const completed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });
    const csv = await readExportText(t, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(csv).toContain('Branch scoped payment');
    expect(csv).toContain('Main Branch');
    expect(csv).toContain('75');
  });

  test('download url is available to members with export read access', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await t.run(async (ctx) => {
      const createdAt = Date.now();
      const expenseId = await ctx.db.insert('expenses', {
        clinicId,
        category: 'other',
        title: 'Download permission fixture',
        totalAmount: 10,
        createdAt,
        updatedAt: createdAt
      });
      await ctx.db.insert('expenseItems', {
        clinicId,
        expenseId,
        description: 'Exportable row',
        quantity: 1,
        unitCost: 10,
        totalCost: 10,
        createdAt,
        updatedAt: createdAt
      });
    });
    const member = await createAuthedUser(t, {
      email: 'reports-member@example.com',
      name: 'Reports Member'
    });
    const patientRoleId = await getSystemRoleId(t, SYSTEM_ROLES.PATIENT);
    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: member.userId,
        clinicId,
        roleId: patientRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });
    const exportJobId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });
    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId
    });

    await owner.authed.mutation(api.memberPermissions.setMember, {
      clinicId,
      memberId,
      permissionNames: [PERMISSIONS.EXPORTS_READ]
    });

    const download = await member.authed.query(api.exports.getDownloadUrl, {
      clinicId,
      exportJobId
    });

    expect(download.fileName).toMatch(/\.csv$/);
  });

  test('processExportJob fails an empty export instead of storing a blank file', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'csv',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const failed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });

    expect(failed.status).toBe('failed');
    expect(failed.rowCount).toBe(0);
    expect(failed.fileName).toBeNull();
    expect(failed.fileSizeBytes).toBeNull();
    expect(failed.errorMessage).toBe(
      'No records match the selected export filters.'
    );
  });

  test('processExportJob completes an xlsx export', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await t.run(async (ctx) => {
      const createdAt = Date.now();
      const expenseId = await ctx.db.insert('expenses', {
        clinicId,
        category: 'other',
        title: 'Printer toner',
        totalAmount: 120,
        createdAt,
        updatedAt: createdAt
      });
      await ctx.db.insert('expenseItems', {
        clinicId,
        expenseId,
        description: 'Toner cartridge',
        quantity: 1,
        unitCost: 120,
        totalCost: 120,
        createdAt,
        updatedAt: createdAt
      });
    });

    const createdId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return await ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'xlsx',
        status: 'pending',
        duration: 'all_time',
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    await owner.authed.action(api['internal/exports'].processExportJob, {
      exportJobId: createdId
    });

    const completed = await owner.authed.query(api.exports.get, {
      clinicId,
      exportJobId: createdId
    });

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(completed.fileName).toMatch(/\.xlsx$/);
    expect(completed.fileSizeBytes).toBeGreaterThan(0);

    const workbook = XLSX.read(await readExportBytes(t, createdId));
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]!];
    if (!firstSheet) {
      throw new Error('export worksheet missing');
    }
    const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1 });

    expect(rows[0]).toContain('Title');
    expect(rows[1]).toContain('Printer toner');
    expect(rows[1]).toContain('Toner cartridge');
    expect(rows[1]).toContain(120);
  });
});
