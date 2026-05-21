import * as XLSX from 'xlsx';
import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { PERMISSIONS, SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

async function withExportBlob<R>(
  t: T,
  exportJobId: Id<'exportJobs'>,
  read: (blob: Blob) => Promise<R>
) {
  return t.run(async (ctx) => {
    const job = await ctx.db.get(exportJobId);
    if (!job?.storageId) throw new Error('export storage missing');
    const blob = await ctx.storage.get(job.storageId);
    if (!blob) throw new Error('export blob missing');
    return read(blob);
  });
}

const readExportText = (t: T, id: Id<'exportJobs'>) =>
  withExportBlob(t, id, (blob) => blob.text());

async function readExportBytes(t: T, id: Id<'exportJobs'>) {
  const bytes = await withExportBlob(t, id, async (blob) =>
    Array.from(new Uint8Array(await blob.arrayBuffer()))
  );
  return Uint8Array.from(bytes);
}

async function insertExportJob(
  t: T,
  args: {
    clinicId: Id<'clinics'>;
    createdBy: Id<'users'>;
    entityType: 'expenses' | 'invoices' | 'payments';
    format: 'csv' | 'xlsx';
    status?: 'pending' | 'processing';
    duration?: 'all_time' | 'last_month';
    branchId?: Id<'branches'>;
  }
) {
  return t.run(async (ctx) => {
    const timestamp = Date.now();
    return ctx.db.insert('exportJobs', {
      clinicId: args.clinicId,
      createdBy: args.createdBy,
      entityType: args.entityType,
      format: args.format,
      status: args.status ?? 'pending',
      duration: args.duration ?? 'all_time',
      ...(args.branchId ? { branchId: args.branchId } : {}),
      ...(args.status === 'processing' ? { startedAt: timestamp } : {}),
      createdAt: timestamp,
      updatedAt: timestamp
    });
  });
}

async function seedExpense(
  t: T,
  clinicId: Id<'clinics'>,
  args: {
    title: string;
    notes?: string;
    description: string;
    quantity: number;
    unitCost: number;
    totalAmount: number;
  }
) {
  await t.run(async (ctx) => {
    const createdAt = Date.now();
    const expenseId = await ctx.db.insert('expenses', {
      clinicId,
      category: 'other',
      title: args.title,
      ...(args.notes ? { notes: args.notes } : {}),
      totalAmount: args.totalAmount,
      createdAt,
      updatedAt: createdAt
    });
    await ctx.db.insert('expenseItems', {
      clinicId,
      expenseId,
      description: args.description,
      quantity: args.quantity,
      unitCost: args.unitCost,
      totalCost: args.totalAmount,
      createdAt,
      updatedAt: createdAt
    });
  });
}

async function processAndGet(owner: Owner, clinicId: Id<'clinics'>, exportJobId: Id<'exportJobs'>) {
  await owner.authed.action(api['internal/exports'].processExportJob, { exportJobId });
  return owner.authed.query(api.exports.get, { clinicId, exportJobId });
}

async function setupBillableInvoice(
  t: T,
  owner: Owner,
  clinicId: Id<'clinics'>,
  treatmentPrice = 200,
  options?: { branchPublicId?: string }
) {
  const setup = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) throw new Error('owner member missing');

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
  const { invoiceId } = await owner.authed.mutation(api.invoices.create, { clinicId, visitId });

  return { invoiceId, patientId, branchId: setup.branchId };
}

const paymentCsvExport = (
  owner: Owner,
  clinicId: Id<'clinics'>,
  duration: 'all_time' | 'last_month' = 'all_time'
) =>
  owner.authed.mutation(api.exports.create, {
    clinicId,
    entityType: 'payments',
    format: 'csv',
    duration
  });

describe('exports', () => {
  test('list returns the jobs for the clinic newest first', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await paymentCsvExport(owner, clinicId);
    const second = await owner.authed.mutation(api.exports.create, {
      clinicId,
      entityType: 'invoices',
      format: 'xlsx',
      duration: 'last_month'
    });
    const jobs = await owner.authed.query(api.exports.list, { clinicId, limit: 1 });

    expect(jobs.data).toHaveLength(1);
    expect(jobs.data[0]?.id).toBe(second.id);
    expect(jobs.meta.hasNextPage).toBe(true);
    expect(jobs.meta.total).toBe(2);
  });

  test('create allows a third job in a row for the same member', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await paymentCsvExport(owner, clinicId);
    await paymentCsvExport(owner, clinicId);
    const third = await paymentCsvExport(owner, clinicId);

    expect(third.id).toBeDefined();
  });

  test('processing jobs are exposed as pending in reports', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const exportJobId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv',
      status: 'processing'
    });
    const detail = await owner.authed.query(api.exports.get, { clinicId, exportJobId });
    const pendingJobs = await owner.authed.query(api.exports.list, {
      clinicId,
      status: 'pending'
    });

    expect(detail.status).toBe('pending');
    expect(pendingJobs.data.some((job) => job.id === exportJobId)).toBe(true);
    expect(pendingJobs.data.find((job) => job.id === exportJobId)?.status).toBe('pending');
  });

  test('processExportJob completes a csv export and exposes a download url', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await seedExpense(t, clinicId, {
      title: 'Office supplies',
      notes: 'April restock',
      description: 'Gloves',
      quantity: 3,
      unitCost: 15,
      totalAmount: 45
    });
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv'
    });
    const completed = await processAndGet(owner, clinicId, createdId);
    const download = await owner.authed.query(api.exports.getDownloadUrl, {
      clinicId,
      exportJobId: createdId
    });
    const csv = await readExportText(t, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(completed.fileName).toMatch(/\.csv$/);
    expect(completed.fileSizeBytes).toBeGreaterThan(0);
    expect(download.fileName).toBe(completed.fileName);
    expect(download.url).toBeTruthy();
    expect(csv).toContain('Expense ID,Title,Category,Branch,Expense Total');
    expect(csv).toContain('Office supplies');
    expect(csv).toContain('Gloves');
    expect(csv).toContain('45');
  });

  test('processExportJob exports invoice rows with real invoice data', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { invoiceId } = await setupBillableInvoice(t, owner, clinicId, 250);
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'invoices',
      format: 'csv'
    });
    const completed = await processAndGet(owner, clinicId, createdId);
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
    const { invoiceId, patientId } = await setupBillableInvoice(t, owner, clinicId);

    await owner.authed.mutation(api.payments.create, {
      clinicId,
      invoiceId,
      paidByPatientId: patientId,
      amount: 125,
      method: 'cash',
      notes: 'Deposit payment',
      paidAt: 1_700_000_000_000
    });
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'payments',
      format: 'csv'
    });
    const completed = await processAndGet(owner, clinicId, createdId);
    const csv = await readExportText(t, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(csv).toContain('Payment ID,Payment Number,Invoice Number,Patient,Paid By');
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
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'payments',
      format: 'csv',
      branchId
    });
    const completed = await processAndGet(owner, clinicId, createdId);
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

    await seedExpense(t, clinicId, {
      title: 'Download permission fixture',
      description: 'Exportable row',
      quantity: 1,
      unitCost: 10,
      totalAmount: 10
    });
    const member = await createAuthedUser(t, {
      email: 'reports-member@example.com',
      name: 'Reports Member'
    });
    const patientRoleId = await getSystemRoleId(t, SYSTEM_ROLES.PATIENT);
    const memberId = await t.run(async (ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: member.userId,
        clinicId,
        roleId: patientRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );
    const exportJobId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv'
    });

    await processAndGet(owner, clinicId, exportJobId);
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

  test('processExportJob completes an empty export with headers only', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv'
    });
    const completed = await processAndGet(owner, clinicId, createdId);

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(0);
    expect(completed.fileName).toMatch(/\.csv$/);
    expect(completed.fileSizeBytes).toBeGreaterThan(0);
    expect(completed.errorMessage).toBeNull();

    const csvText = await readExportText(t, createdId);
    expect(csvText.split('\r\n').length).toBeGreaterThanOrEqual(1);
    expect(csvText).not.toMatch(/\r\n\r\n/);
  });

  test('processExportJob completes an xlsx export', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await seedExpense(t, clinicId, {
      title: 'Printer toner',
      description: 'Toner cartridge',
      quantity: 1,
      unitCost: 120,
      totalAmount: 120
    });
    const createdId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'xlsx'
    });
    const completed = await processAndGet(owner, clinicId, createdId);
    const workbook = XLSX.read(await readExportBytes(t, createdId));
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]!];
    if (!firstSheet) throw new Error('export worksheet missing');
    const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1 });

    expect(completed.status).toBe('completed');
    expect(completed.rowCount).toBe(1);
    expect(completed.fileName).toMatch(/\.xlsx$/);
    expect(completed.fileSizeBytes).toBeGreaterThan(0);
    expect(rows[0]).toContain('Title');
    expect(rows[1]).toContain('Printer toner');
    expect(rows[1]).toContain('Toner cartridge');
    expect(rows[1]).toContain(120);
  });

  test('getDownloadUrl rejects missing export jobs', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const missingId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv'
    });

    await t.run(async (ctx) => {
      await ctx.db.delete(missingId);
    });

    await expectRejectedWithCode(
      owner.authed.query(api.exports.getDownloadUrl, {
        clinicId,
        exportJobId: missingId
      }),
      ERROR_CODES.EXPORT_JOB_NOT_FOUND
    );
  });

  test('getDownloadUrl rejects exports that are still processing', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const pendingId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv',
      status: 'pending'
    });
    const processingId = await insertExportJob(t, {
      clinicId,
      createdBy: owner.userId,
      entityType: 'expenses',
      format: 'csv',
      status: 'processing'
    });

    await expectRejectedWithCode(
      owner.authed.query(api.exports.getDownloadUrl, {
        clinicId,
        exportJobId: pendingId
      }),
      ERROR_CODES.EXPORT_JOB_PROCESSING
    );
    await expectRejectedWithCode(
      owner.authed.query(api.exports.getDownloadUrl, {
        clinicId,
        exportJobId: processingId
      }),
      ERROR_CODES.EXPORT_JOB_PROCESSING
    );
  });

  test('getDownloadUrl rejects exports without an available file', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const failedId = await t.run(async (ctx) => {
      const timestamp = Date.now();

      return ctx.db.insert('exportJobs', {
        clinicId,
        createdBy: owner.userId,
        entityType: 'expenses',
        format: 'csv',
        status: 'failed',
        duration: 'all_time',
        errorMessage: 'Export worker failed',
        createdAt: timestamp,
        updatedAt: timestamp,
        finishedAt: timestamp
      });
    });

    await expectRejectedWithCode(
      owner.authed.query(api.exports.getDownloadUrl, {
        clinicId,
        exportJobId: failedId
      }),
      ERROR_CODES.EXPORT_JOB_FILE_UNAVAILABLE
    );
  });
});
