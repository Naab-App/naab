import * as XLSX from 'xlsx';
import { v } from 'convex/values';
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import {
  internalAction,
  internalMutation,
  internalQuery,
  type QueryCtx
} from '../_generated/server';
import { AppError, ERROR_CODES, isAppError } from '../lib/errors';
import { buildExportJobObjectKey } from '../lib/s3Keys';
import { putObjectBytes } from '../lib/s3';
import { formatInvoiceDisplayId } from '../lib/invoiceDisplay';
import {
  isDefined,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule
} from '../lib/listing';
import { PERMISSIONS } from '../lib/rbac/constants';
import { invoiceScopeFor } from '../model/authz/dentist';
import { loadMemberContext } from '../model/authz/memberContext';
import { hasPermission } from '../model/authz/permissions';
import { createNotification } from '../model/notifications';
import { buildExpenseReadModel, buildInvoiceReadModel } from '../model/readModels';

const CSV_CONTENT_TYPE = 'text/csv;charset=utf-8';
const XLSX_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const EMPTY_EXPORT_ERROR_MESSAGE =
  'No records match the selected export filters.';

type ExportJob = Doc<'exportJobs'>;
type ExportScalar = boolean | number | string | null;
type ExportRow = Record<string, ExportScalar>;

interface ExportColumn {
  key: string;
  header: string;
}

interface ExportDataset {
  columns: ExportColumn[];
  rows: ExportRow[];
  fileName: string;
}

interface ExportScope {
  clinicId: Id<'clinics'>;
  memberCtx: NonNullable<Awaited<ReturnType<typeof loadMemberContext>>>;
  job: ExportJob;
}

interface InvoiceBundle {
  raw: Doc<'invoices'>;
  detailed: Awaited<ReturnType<typeof buildInvoiceReadModel>>;
  branchNames: string[];
  rawPayments: Doc<'payments'>[];
}

function buildCalendarCutoff(
  duration: ExportJob['duration'],
  anchorTimestamp: number
): null | number {
  if (duration === 'all_time') {
    return null;
  }

  const cursor = new Date(anchorTimestamp);

  switch (duration) {
    case 'last_day':
      cursor.setDate(cursor.getDate() - 1);
      break;
    case 'last_week':
      cursor.setDate(cursor.getDate() - 7);
      break;
    case 'last_month':
      cursor.setMonth(cursor.getMonth() - 1);
      break;
    case 'last_year':
      cursor.setFullYear(cursor.getFullYear() - 1);
      break;
    default:
      return null;
  }

  return cursor.getTime();
}

function sanitizeFileToken(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const normalized = trimmed.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  return normalized.length > 0 ? normalized : 'export';
}

function buildFileName(job: ExportJob): string {
  const stamp = new Date(job.createdAt)
    .toISOString()
    .replace(/:/g, '-')
    .replace(/\.\d{3}Z$/, 'Z');

  return `${sanitizeFileToken(job.entityType)}-${stamp}.${job.format}`;
}

function normaliseSearch(value: string | undefined): null | string {
  if (!value) {
    return null;
  }

  const trimmed = value.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

function rowMatchesSearch(row: ExportRow, search: null | string): boolean {
  if (!search) {
    return true;
  }

  return Object.values(row).some((value) =>
    String(value ?? '')
      .toLowerCase()
      .includes(search)
  );
}

function rowMatchesRule(row: ExportRow, rule: BackendFilterRule): boolean {
  const value = row[rule.field];

  if (value === undefined) {
    return true;
  }

  if (typeof value === 'number') {
    return matchesNumberRule(value, rule.operator, rule.value);
  }

  if (
    typeof value === 'string' &&
    (rule.field.endsWith('At') || /^\d{4}-\d{2}-\d{2}T/.test(value))
  ) {
    return matchesDateRule(value, rule.operator, rule.value);
  }

  return matchesStringRule(
    value === null ? null : String(value),
    rule.operator,
    rule.value
  );
}

function escapeCsvCell(value: ExportScalar): string {
  const raw =
    value === null || value === undefined
      ? ''
      : typeof value === 'boolean'
        ? (value ? 'TRUE' : 'FALSE')
        : String(value);

  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }

  return raw;
}

function serialiseCsv(dataset: ExportDataset): string {
  const header = dataset.columns.map((column) => escapeCsvCell(column.header)).join(',');
  const rows = dataset.rows.map((row) =>
    dataset.columns.map((column) => escapeCsvCell(row[column.key] ?? null)).join(',')
  );

  return ['\uFEFF' + header, ...rows].join('\r\n');
}

function sanitiseSheetName(name: string): string {
  const cleaned = name.replace(/[\\/*?:[\]]/g, ' ').trim();
  const fallback = cleaned.length > 0 ? cleaned : 'Export';

  return fallback.slice(0, 31);
}

function buildXlsxBlob(dataset: ExportDataset): Blob {
  const workbook = XLSX.utils.book_new();
  const sheetRows = [
    dataset.columns.map((column) => column.header),
    ...dataset.rows.map((row) =>
      dataset.columns.map((column) => row[column.key] ?? '')
    )
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    sanitiseSheetName(dataset.fileName.replace(/\.[^.]+$/, ''))
  );

  const arrayBuffer = XLSX.write(workbook, {
    bookType: 'xlsx',
    compression: true,
    type: 'array'
  });

  return new Blob([arrayBuffer], { type: XLSX_CONTENT_TYPE });
}

function buildFailureMessage(error: unknown): string {
  if (isAppError(error)) {
    switch (error.code) {
      case ERROR_CODES.INSUFFICIENT_PERMISSIONS:
        return 'Export access is no longer available.';
      case ERROR_CODES.NOT_A_CLINIC_MEMBER:
        return 'Export requester is no longer a clinic member.';
      case ERROR_CODES.EXPORT_JOB_NOT_FOUND:
        return 'Export job was not found.';
      default:
        return 'Export generation failed.';
    }
  }

  return 'Export generation failed.';
}

async function resolveScope(
  ctx: QueryCtx,
  job: ExportJob
): Promise<ExportScope> {
  const memberCtx = await loadMemberContext(ctx, job.createdBy, job.clinicId);
  if (!memberCtx) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  switch (job.entityType) {
    case 'expenses':
      if (!hasPermission(memberCtx.permissions, PERMISSIONS.EXPENSES_READ)) {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    case 'invoices':
      if (invoiceScopeFor(memberCtx) === 'none') {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    case 'payments':
      if (!hasPermission(memberCtx.permissions, PERMISSIONS.PAYMENTS_READ)) {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    default:
      throw new AppError(ERROR_CODES.INTERNAL);
  }

  return {
    clinicId: job.clinicId,
    memberCtx,
    job
  };
}

async function listInvoiceBundles(
  ctx: QueryCtx,
  scope: ExportScope,
  options?: { restrictToOwnDentist?: boolean }
): Promise<InvoiceBundle[]> {
  const invoices = await ctx.db
    .query('invoices')
    .withIndex('by_clinic', (q) => q.eq('clinicId', scope.clinicId))
    .collect();
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);
  const shouldRestrictToOwnDentist =
    options?.restrictToOwnDentist === true &&
    invoiceScopeFor(scope.memberCtx) === 'own' &&
    scope.memberCtx.dentistId !== null;

  const rawInvoices = invoices.filter((invoice: Doc<'invoices'>) => {
    if (invoice.deletedAt !== undefined) {
      return false;
    }
    if (shouldRestrictToOwnDentist && invoice.dentistId !== scope.memberCtx.dentistId) {
      return false;
    }

    const sourceDate = invoice.issuedAt ?? invoice.createdAt;
    return cutoff === null || sourceDate >= cutoff;
  });

  const rawPayments = await Promise.all(
    rawInvoices.map((invoice) =>
      ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
        .collect()
    )
  );
  const detailedInvoices = await Promise.all(
    rawInvoices.map((invoice) => buildInvoiceReadModel(ctx, invoice))
  );
  const branchIds = Array.from(
    new Set(
      detailedInvoices.flatMap((invoice) =>
        invoice.visits.map((visit) => visit.branchId as Id<'branches'>)
      )
    )
  );
  const branches = await Promise.all(branchIds.map((branchId) => ctx.db.get(branchId)));
  const branchNameById = new Map(
    branches
      .filter(isDefined)
      .map((branch) => [branch._id, branch.name])
  );

  return rawInvoices.map((raw, index) => {
    const detailed = detailedInvoices[index]!;
    const branchNames = Array.from(
      new Set(
        detailed.visits
          .map((visit) => branchNameById.get(visit.branchId as Id<'branches'>) ?? null)
          .filter((name): name is string => !!name)
      )
    );

    return {
      raw,
      detailed,
      branchNames,
      rawPayments: rawPayments[index]!
    };
  });
}

async function buildExpensesDataset(
  ctx: QueryCtx,
  scope: ExportScope
): Promise<ExportDataset> {
  const expenses = await ctx.db
    .query('expenses')
    .withIndex('by_clinic', (q) => q.eq('clinicId', scope.clinicId))
    .collect();
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);
  const search = normaliseSearch(scope.job.search);
  const filterNode = parseFilterNode(scope.job.filtersJson);

  const visibleExpenses = expenses.filter((expense: Doc<'expenses'>) => {
    if (expense.deletedAt !== undefined) {
      return false;
    }
    if (scope.job.branchId && expense.branchId !== scope.job.branchId) {
      return false;
    }

    return cutoff === null || expense.createdAt >= cutoff;
  });

  const detailedExpenses = await Promise.all(
    visibleExpenses.map((expense) => buildExpenseReadModel(ctx, expense))
  );
  const rows = detailedExpenses
    .flatMap((expense) => {
      const items = expense.items.length > 0 ? expense.items : [null];

      return items.map((item) => ({
        expenseId: expense.id,
        title: visibleExpenses.find((candidate) => candidate._id === expense.id)?.title ?? '',
        category: expense.category,
        branchName: expense.branchName || '',
        totalAmount: Number(expense.totalAmount),
        itemName: item?.stockItemName ?? '',
        quantity: item?.quantity ?? 0,
        unitPrice: item?.unitPrice ?? 0,
        itemTotal: item?.totalPrice ?? 0,
        notes: expense.notes ?? '',
        createdAt: expense.createdAt,
        updatedAt: expense.updatedAt
      }));
    })
    .filter((row) => rowMatchesSearch(row, search))
    .filter((row) => matchesFilterNode(row, filterNode, rowMatchesRule));

  return {
    columns: [
      { key: 'expenseId', header: 'Expense ID' },
      { key: 'title', header: 'Title' },
      { key: 'category', header: 'Category' },
      { key: 'branchName', header: 'Branch' },
      { key: 'totalAmount', header: 'Expense Total' },
      { key: 'itemName', header: 'Item' },
      { key: 'quantity', header: 'Quantity' },
      { key: 'unitPrice', header: 'Unit Price' },
      { key: 'itemTotal', header: 'Item Total' },
      { key: 'notes', header: 'Notes' },
      { key: 'createdAt', header: 'Created At' },
      { key: 'updatedAt', header: 'Updated At' }
    ],
    rows,
    fileName: buildFileName(scope.job)
  };
}

async function buildInvoicesDataset(
  ctx: QueryCtx,
  scope: ExportScope
): Promise<ExportDataset> {
  const bundles = await listInvoiceBundles(ctx, scope, {
    restrictToOwnDentist: true
  });
  const search = normaliseSearch(scope.job.search);
  const filterNode = parseFilterNode(scope.job.filtersJson);

  const rows = bundles
    .filter(
      (bundle) =>
        !scope.job.branchId ||
        bundle.detailed.visits.some(
          (visit) => visit.branchId === scope.job.branchId
        )
    )
    .map((bundle) => {
      const dentistName =
        bundle.detailed.visitDetails?.dentistName ??
        bundle.detailed.visit?.dentistName ??
        '';

      return {
        invoiceId: bundle.detailed.id,
        invoiceNumber: formatInvoiceDisplayId(bundle.detailed.invoiceNumber),
        title: bundle.detailed.title,
        status: bundle.detailed.status,
        patientName: bundle.detailed.patient?.fullName ?? '',
        address:
          bundle.detailed.billingPatient?.address ??
          bundle.detailed.patient?.address ??
          '',
        dentistName,
        branches: bundle.branchNames.join(', '),
        totalAmount: Number(bundle.detailed.totalAmount),
        paidAmount: Number(bundle.detailed.paidAmount),
        balance: Number(bundle.detailed.balance),
        paymentsCount: bundle.detailed.payments?.length ?? 0,
        createdAt: bundle.detailed.createdAt,
        updatedAt: bundle.detailed.updatedAt
      };
    })
    .filter((row) => rowMatchesSearch(row, search))
    .filter((row) => matchesFilterNode(row, filterNode, rowMatchesRule));

  return {
    columns: [
      { key: 'invoiceId', header: 'Invoice ID' },
      { key: 'invoiceNumber', header: 'Invoice Number' },
      { key: 'title', header: 'Title' },
      { key: 'status', header: 'Status' },
      { key: 'patientName', header: 'Patient' },
      { key: 'address', header: 'Address' },
      { key: 'dentistName', header: 'Dentist' },
      { key: 'branches', header: 'Branches' },
      { key: 'totalAmount', header: 'Total Amount' },
      { key: 'paidAmount', header: 'Paid Amount' },
      { key: 'balance', header: 'Balance' },
      { key: 'paymentsCount', header: 'Payments Count' },
      { key: 'createdAt', header: 'Created At' },
      { key: 'updatedAt', header: 'Updated At' }
    ],
    rows,
    fileName: buildFileName(scope.job)
  };
}

async function buildPaymentsDataset(
  ctx: QueryCtx,
  scope: ExportScope
): Promise<ExportDataset> {
  const bundles = await listInvoiceBundles(ctx, scope, {
    restrictToOwnDentist:
      invoiceScopeFor(scope.memberCtx) === 'own' &&
      scope.memberCtx.dentistId !== null
  });
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);
  const search = normaliseSearch(scope.job.search);
  const filterNode = parseFilterNode(scope.job.filtersJson);

  const rows = bundles
    .filter(
      (bundle) =>
        !scope.job.branchId ||
        bundle.detailed.visits.some(
          (visit) => visit.branchId === scope.job.branchId
        )
    )
    .flatMap((bundle) => {
      const rawPaymentById = new Map(
        bundle.rawPayments.map((payment) => [payment._id, payment])
      );
      const dentistName =
        bundle.detailed.visitDetails?.dentistName ??
        bundle.detailed.visit?.dentistName ??
        '';
      const branchNames = bundle.branchNames.join(', ');

      return (bundle.detailed.payments ?? []).map((payment) => {
        const rawPayment = rawPaymentById.get(payment.id as Id<'payments'>);

        return {
          paymentId: payment.id,
          paymentNumber: payment.paymentNumber,
          invoiceNumber: formatInvoiceDisplayId(bundle.detailed.invoiceNumber),
          patientName: bundle.detailed.patient?.fullName ?? '',
          payerName: rawPayment?.paidByPatientNameSnapshot ?? '',
          dentistName,
          branches: branchNames,
          amount: Number(payment.amount),
          paymentMethod: payment.paymentMethod,
          sourceType: payment.sourceType,
          receivedAt: payment.receivedAt,
          notes: payment.notes ?? '',
          createdAt: payment.createdAt
        };
      });
    })
    .filter((row) => {
      if (!cutoff) {
        return true;
      }

      return Date.parse(row.receivedAt) >= cutoff;
    })
    .filter((row) => rowMatchesSearch(row, search))
    .filter((row) => matchesFilterNode(row, filterNode, rowMatchesRule));

  return {
    columns: [
      { key: 'paymentId', header: 'Payment ID' },
      { key: 'paymentNumber', header: 'Payment Number' },
      { key: 'invoiceNumber', header: 'Invoice Number' },
      { key: 'patientName', header: 'Patient' },
      { key: 'payerName', header: 'Paid By' },
      { key: 'dentistName', header: 'Dentist' },
      { key: 'branches', header: 'Branches' },
      { key: 'amount', header: 'Amount' },
      { key: 'paymentMethod', header: 'Method' },
      { key: 'sourceType', header: 'Source Type' },
      { key: 'receivedAt', header: 'Received At' },
      { key: 'notes', header: 'Notes' },
      { key: 'createdAt', header: 'Created At' }
    ],
    rows,
    fileName: buildFileName(scope.job)
  };
}

export const getExportJobClinicId = internalQuery({
  args: {
    exportJobId: v.id('exportJobs')
  },
  returns: v.union(v.id('clinics'), v.null()),
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.exportJobId);

    return job?.clinicId ?? null;
  }
});

export const markStatus = internalMutation({
  args: {
    exportJobId: v.id('exportJobs'),
    status: v.union(
      v.literal('pending'),
      v.literal('processing'),
      v.literal('completed'),
      v.literal('failed'),
      v.literal('cancelled')
    ),
    errorMessage: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    const now = Date.now();
    const patch: Record<string, unknown> = {
      status: args.status,
      errorMessage: args.errorMessage,
      updatedAt: now
    };

    if (args.status === 'processing' && exportJob.startedAt === undefined) {
      patch.startedAt = now;
    }
    if (
      args.status === 'completed' ||
      args.status === 'failed' ||
      args.status === 'cancelled'
    ) {
      patch.finishedAt = now;
    }

    await ctx.db.patch(exportJob._id, patch);
  }
});

export const beginProcessing = internalMutation({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === 'cancelled') {
      return false;
    }
    if (exportJob.status === 'completed' || exportJob.status === 'failed') {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      status: 'processing',
      errorMessage: undefined,
      startedAt: exportJob.startedAt ?? now,
      updatedAt: now
    });

    return true;
  }
});

export const finalizeSuccess = internalMutation({
  args: {
    exportJobId: v.id('exportJobs'),
    storageId: v.string(),
    fileName: v.string(),
    fileSizeBytes: v.number(),
    rowCount: v.number()
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === 'cancelled') {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      status: 'completed',
      storageId: args.storageId,
      fileName: args.fileName,
      fileSizeBytes: args.fileSizeBytes,
      rowCount: args.rowCount,
      errorMessage: undefined,
      finishedAt: now,
      updatedAt: now
    });
    await createNotification(ctx, {
      userId: exportJob.createdBy,
      clinicId: exportJob.clinicId,
      actorUserId: null,
      type: 'export_ready',
      title: 'Export is ready',
      body: `${args.fileName} is ready to download.`,
      actionUrl: '/reports',
      entityType: 'export',
      entityId: exportJob._id,
      metadata: {
        exportJobId: exportJob._id,
        entityType: exportJob.entityType,
        fileName: args.fileName
      }
    });

    return true;
  }
});

export const finalizeFailure = internalMutation({
  args: {
    exportJobId: v.id('exportJobs'),
    errorMessage: v.string()
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === 'cancelled') {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      status: 'failed',
      errorMessage: args.errorMessage,
      finishedAt: now,
      updatedAt: now
    });

    return true;
  }
});

export const getJobDataset = internalQuery({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.exportJobId);
    if (!job) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (job.status === 'cancelled') {
      return null;
    }

    const scope = await resolveScope(ctx, job);

    switch (job.entityType) {
      case 'expenses':
        return await buildExpensesDataset(ctx, scope);
      case 'invoices':
        return await buildInvoicesDataset(ctx, scope);
      case 'payments':
        return await buildPaymentsDataset(ctx, scope);
      default:
        throw new AppError(ERROR_CODES.INTERNAL);
    }
  }
});

export const processExportJob = internalAction({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    const shouldContinue = await ctx.runMutation(
      internal.internal.exports.beginProcessing,
      {
        exportJobId: args.exportJobId
      }
    );
    if (!shouldContinue) {
      return;
    }

    try {
      const clinicId = await ctx.runQuery(
        internal.internal.exports.getExportJobClinicId,
        {
          exportJobId: args.exportJobId
        }
      );
      if (!clinicId) {
        await ctx.runMutation(internal.internal.exports.finalizeFailure, {
          exportJobId: args.exportJobId,
          errorMessage: buildFailureMessage(
            new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND)
          )
        });

        return;
      }

      const dataset = await ctx.runQuery(internal.internal.exports.getJobDataset, {
        exportJobId: args.exportJobId
      });
      if (!dataset) {
        return;
      }
      if (dataset.rows.length === 0) {
        await ctx.runMutation(internal.internal.exports.finalizeFailure, {
          exportJobId: args.exportJobId,
          errorMessage: EMPTY_EXPORT_ERROR_MESSAGE
        });

        return;
      }

      const blob =
        dataset.fileName.endsWith('.xlsx')
          ? buildXlsxBlob(dataset)
          : new Blob([serialiseCsv(dataset)], { type: CSV_CONTENT_TYPE });
      const arrayBuffer = await blob.arrayBuffer();
      const storageKey = buildExportJobObjectKey(
        clinicId,
        args.exportJobId,
        dataset.fileName
      );
      await putObjectBytes({
        key: storageKey,
        body: new Uint8Array(arrayBuffer),
        contentType: blob.type,
        cacheControl: 'private, max-age=0, no-store'
      });
      const saved = await ctx.runMutation(
        internal.internal.exports.finalizeSuccess,
        {
          exportJobId: args.exportJobId,
          storageId: storageKey,
          fileName: dataset.fileName,
          fileSizeBytes: blob.size,
          rowCount: dataset.rows.length
        }
      );

      if (!saved) {
        await ctx.runAction(internal.internal.s3Cleanup.deleteObject, {
          key: storageKey
        });
      }
    } catch (error) {
      await ctx.runMutation(internal.internal.exports.finalizeFailure, {
        exportJobId: args.exportJobId,
        errorMessage: buildFailureMessage(error)
      });
    }
  }
});
