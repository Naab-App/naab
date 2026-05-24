import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { applyLifoRefund } from './refunds';
import { getPatientLedgerBalance } from './ledger';
import { requirePatient, requireVisit } from '../clinical/records';
import { adjustOutstandingForInvoiceChange } from '../financialAggregates';
import { refreshInvoiceSearchText } from './invoiceSearch';
import { isVisitInvoiceBillable } from '../readModels';
import { listInvoiceLiveVisits } from './invoiceVisits';

type DbCtx = Pick<MutationCtx, 'db'>;

async function invoiceTargetTotal(
  ctx: DbCtx,
  invoice: Pick<Doc<'invoices'>, 'deletedAt' | 'treatmentPlanId' | 'visitId'>
) {
  if (invoice.deletedAt !== undefined) {
    return 0;
  }

  const visits = await listInvoiceLiveVisits(ctx, invoice);
  return visits
    .filter((visit) => isVisitInvoiceBillable(visit))
    .reduce((sum, visit) => sum + visit.totalPrice, 0);
}

function sumEffectivePaid(payments: { effectiveAmount: number }[]) {
  return payments.reduce((sum, payment) => sum + payment.effectiveAmount, 0);
}

export async function recomputeVisit(
  ctx: DbCtx,
  clinicId: Id<'clinics'>,
  visitId: Id<'visits'>
) {
  const visit = await requireVisit(ctx, clinicId, visitId);
  const lines = await ctx.db
    .query('visitToothTreatments')
    .withIndex('by_visit', (q) => q.eq('visitId', visit._id))
    .collect();
  const totalPrice = lines.reduce(
    (sum, line) => sum + line.effectivePrice,
    0
  );

  await ctx.db.patch(visit._id, {
    totalPrice,
    updatedAt: Date.now()
  });
}

export async function recomputeInvoice(
  ctx: DbCtx,
  clinicId: Id<'clinics'>,
  invoiceId: Id<'invoices'>,
  userId?: Id<'users'>
) {
  const invoice = await ctx.db.get(invoiceId);
  if (!invoice || invoice.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.INVOICE_NOT_FOUND);
  }

  const targetTotal = await invoiceTargetTotal(ctx, invoice);

  let payments = await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();

  let paidAmount = sumEffectivePaid(payments);
  if (paidAmount > targetTotal) {
    const actorUserId = userId ?? payments[0]?.createdBy;
    if (!actorUserId) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }
    await applyLifoRefund(
      ctx,
      clinicId,
      invoice._id,
      paidAmount - targetTotal,
      'invoice_recompute_delta',
      'invoice',
      actorUserId
    );
    payments = await ctx.db
      .query('payments')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
      .collect();
    paidAmount = sumEffectivePaid(payments);
  }

  const refunds = await ctx.db
    .query('paymentRefunds')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();
  const refundedAmount = refunds.reduce(
    (sum, refund) => sum + refund.amount,
    0
  );
  const updatedAt = Date.now();
  const updated: Doc<'invoices'> = {
    ...invoice,
    totalAmount: targetTotal,
    paidAmount,
    refundedAmount,
    updatedAt
  };

  await ctx.db.patch(invoice._id, {
    totalAmount: targetTotal,
    paidAmount,
    refundedAmount,
    updatedAt
  });
  await adjustOutstandingForInvoiceChange(ctx, invoice, updated);
  await refreshInvoiceSearchText(ctx, invoice._id);
}

export async function recomputePatient(
  ctx: DbCtx,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>
) {
  const patient = await requirePatient(ctx, clinicId, patientId);
  const [invoices, visits] = await Promise.all([
    ctx.db
      .query('invoices')
      .withIndex('by_patient', (q) => q.eq('patientId', patient._id))
      .collect(),
    ctx.db
      .query('visits')
      .withIndex('by_patient', (q) => q.eq('patientId', patient._id))
      .collect()
  ]);

  let totalInvoiced = 0;
  let totalPaid = 0;
  let totalUnpaid = 0;
  for (const invoice of invoices) {
    if (invoice.deletedAt !== undefined) {
      continue;
    }
    totalInvoiced += invoice.totalAmount;
    totalPaid += invoice.paidAmount;
    totalUnpaid += Math.max(invoice.totalAmount - invoice.paidAmount, 0);
  }

  let lastVisitAt: number | undefined;
  let visitCount = 0;
  for (const visit of visits) {
    if (visit.deletedAt !== undefined) {
      continue;
    }
    visitCount++;
    const candidate =
      visit.completedAt ?? visit.scheduledAt ?? visit.createdAt;
    if (lastVisitAt === undefined || candidate > lastVisitAt) {
      lastVisitAt = candidate;
    }
  }

  const balance = await getPatientLedgerBalance(ctx, patient._id);

  await ctx.db.patch(patient._id, {
    balance,
    totalInvoiced,
    totalPaid,
    totalUnpaid,
    visitCount,
    lastVisitAt,
    updatedAt: Date.now()
  });
}
