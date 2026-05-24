import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import {
  adjustOutstandingForInvoiceChange,
  deletePaymentFactForPayment,
  syncPaymentFactsForInvoice
} from '../financialAggregates';
import { requireTreatmentPlan, requireVisit } from '../clinical/records';
import { refreshInvoiceSearchText } from './invoiceSearch';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;
type InvoiceOwnership = {
  patientId: Id<'patients'>;
  dentistId: Id<'dentists'>;
};

function activeInvoice(invoices: Doc<'invoices'>[]) {
  return invoices.find((invoice) => invoice.deletedAt === undefined);
}

export async function getInvoiceByVisit(ctx: ReadCtx, visitId: Id<'visits'>) {
  const invoices = await ctx.db
    .query('invoices')
    .withIndex('by_visit', (q) => q.eq('visitId', visitId))
    .collect();

  return activeInvoice(invoices);
}

export async function getInvoiceByTreatmentPlan(
  ctx: ReadCtx,
  treatmentPlanId: Id<'treatmentPlans'>
) {
  const invoices = await ctx.db
    .query('invoices')
    .withIndex('by_treatment_plan', (q) =>
      q.eq('treatmentPlanId', treatmentPlanId)
    )
    .collect();

  return activeInvoice(invoices);
}

export async function getInvoiceForVisit(
  ctx: ReadCtx,
  visit: Pick<Doc<'visits'>, '_id' | 'treatmentPlanId'>,
) {
  return visit.treatmentPlanId
    ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
    : getInvoiceByVisit(ctx, visit._id);
}

async function syncInvoiceFinancials(
  ctx: WriteCtx,
  before: Doc<'invoices'> | null,
  after: Doc<'invoices'> | null
) {
  await adjustOutstandingForInvoiceChange(ctx, before, after);
  if (after) {
    await syncPaymentFactsForInvoice(ctx, after);
  }
}

async function finalizeInvoiceChange(
  ctx: WriteCtx,
  before: Doc<'invoices'> | null,
  invoiceId: Id<'invoices'>
) {
  const after = await ctx.db.get(invoiceId);
  await syncInvoiceFinancials(ctx, before, after);
  await refreshInvoiceSearchText(ctx, invoiceId);
}

export async function ensureInvoice(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  owner: { visitId?: Id<'visits'>; treatmentPlanId?: Id<'treatmentPlans'> },
  ownership?: InvoiceOwnership
) {
  const { patientId, dentistId } =
    ownership ??
    (await resolveInvoiceOwnership(
      ctx,
      clinicId,
      owner.visitId,
      owner.treatmentPlanId
    ));
  const existing = owner.visitId
    ? await getInvoiceByVisit(ctx, owner.visitId)
    : await getInvoiceByTreatmentPlan(
        ctx,
        owner.treatmentPlanId as Id<'treatmentPlans'>
      );
  if (existing) {
    await refreshInvoiceSearchText(ctx, existing._id);
    return existing._id;
  }

  const timestamp = Date.now();
  const invoiceId = await ctx.db.insert('invoices', {
    clinicId,
    invoiceNumber: await allocateUniqueInvoiceCode(ctx, clinicId),
    patientId,
    dentistId,
    visitId: owner.visitId,
    treatmentPlanId: owner.treatmentPlanId,
    status: 'issued',
    totalAmount: 0,
    paidAmount: 0,
    refundedAmount: 0,
    issuedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp
  });
  await refreshInvoiceSearchText(ctx, invoiceId);

  return invoiceId;
}

export async function transferVisitInvoiceToTreatmentPlan(
  ctx: WriteCtx,
  visit: Pick<Doc<'visits'>, '_id'>,
  plan: Pick<Doc<'treatmentPlans'>, '_id' | 'clinicId' | 'dentistId'>
) {
  const invoice = await getInvoiceByVisit(ctx, visit._id);
  if (!invoice) {
    return await ensureInvoice(ctx, plan.clinicId, {
      treatmentPlanId: plan._id
    });
  }

  await ctx.db.patch(invoice._id, {
    visitId: undefined,
    treatmentPlanId: plan._id,
    dentistId: plan.dentistId,
    updatedAt: Date.now()
  });
  await finalizeInvoiceChange(ctx, invoice, invoice._id);

  return invoice._id;
}

export async function softDeleteInvoice(
  ctx: WriteCtx,
  invoiceId: Id<'invoices'>
) {
  const before = await ctx.db.get(invoiceId);
  await ctx.db.patch(invoiceId, {
    deletedAt: Date.now(),
    updatedAt: Date.now()
  });
  await finalizeInvoiceChange(ctx, before, invoiceId);
}

export async function hardDeleteInvoice(
  ctx: WriteCtx,
  invoiceId: Id<'invoices'>
) {
  const before = await ctx.db.get(invoiceId);
  if (before) {
    const [payments, refunds] = await Promise.all([
      ctx.db
        .query('payments')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', before._id))
        .collect(),
      ctx.db
        .query('paymentRefunds')
        .withIndex('by_invoice', (q) => q.eq('invoiceId', before._id))
        .collect()
    ]);
    await Promise.all(
      payments.map(async (payment) => {
        await deletePaymentFactForPayment(ctx, payment._id);
        await ctx.db.delete(payment._id);
      })
    );
    await Promise.all(refunds.map((refund) => ctx.db.delete(refund._id)));
  }
  await adjustOutstandingForInvoiceChange(ctx, before, null);
  await ctx.db.delete(invoiceId);
}

const INVOICE_CODE_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const INVOICE_CODE_LEN = 4;
const INVOICE_CODE_MAX_ATTEMPTS = 64;

function randomInvoiceCode(): string {
  const bytes = new Uint8Array(INVOICE_CODE_LEN);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < INVOICE_CODE_LEN; i++) {
    out += INVOICE_CODE_CHARSET[bytes[i]! % INVOICE_CODE_CHARSET.length];
  }

  return out;
}

async function allocateUniqueInvoiceCode(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>
): Promise<string> {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  for (let attempt = 0; attempt < INVOICE_CODE_MAX_ATTEMPTS; attempt++) {
    const code = randomInvoiceCode();
    const clash = await ctx.db
      .query('invoices')
      .withIndex('by_clinic_number', (q) =>
        q.eq('clinicId', clinicId).eq('invoiceNumber', code)
      )
      .first();
    if (!clash) {
      return code;
    }
  }

  throw new AppError(ERROR_CODES.INTERNAL);
}

export async function resolveInvoiceOwnership(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  visitId?: Id<'visits'>,
  treatmentPlanId?: Id<'treatmentPlans'>
) {
  if (!visitId === !treatmentPlanId) {
    throw new AppError(ERROR_CODES.INVOICE_XOR_VIOLATION);
  }

  if (visitId) {
    const visit = await requireVisit(ctx, clinicId, visitId);
    if (visit.treatmentPlanId) {
      throw new AppError(ERROR_CODES.INVOICE_VISIT_IN_PLAN);
    }

    return {
      patientId: visit.patientId,
      dentistId: visit.dentistId
    };
  }

  const plan = await requireTreatmentPlan(
    ctx,
    clinicId,
    treatmentPlanId as Id<'treatmentPlans'>
  );
  return {
    patientId: plan.patientId,
    dentistId: plan.dentistId
  };
}
