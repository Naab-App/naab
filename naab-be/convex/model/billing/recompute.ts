import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { applyLifoRefund } from './refunds';
import { getPatientLedgerBalance } from './ledger';
import { requirePatient, requireVisit } from '../clinical/records';
import { listLiveVisitsForPlan } from '../clinical/common';
import { adjustOutstandingForInvoiceChange } from '../financialAggregates';
import { refreshInvoiceSearchText } from './invoiceSearch';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

async function computeInvoiceTargetTotal(
  ctx: ReadCtx,
  invoice: {
    _id: Id<'invoices'>;
    visitId?: Id<'visits'>;
    treatmentPlanId?: Id<'treatmentPlans'>;
    deletedAt?: number;
  }
) {
  if (invoice.deletedAt !== undefined) {
    return 0;
  }

  if (invoice.visitId) {
    const visit = await ctx.db.get(invoice.visitId);
    if (!visit || visit.deletedAt !== undefined) {
      return 0;
    }

    return visit.status === 'scheduled' || visit.status === 'completed'
      ? visit.totalPrice
      : 0;
  }

  if (invoice.treatmentPlanId) {
    const visits = await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
    return visits
      .filter(
        (visit) => visit.status === 'scheduled' || visit.status === 'completed'
      )
      .reduce((sum, visit) => sum + visit.totalPrice, 0);
  }

  return 0;
}

export async function recomputeVisit(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  visitId: Id<'visits'>
) {
  const visit = await requireVisit(ctx, clinicId, visitId);
  const lines = await ctx.db
    .query('visitToothTreatments')
    .withIndex('by_visit', (q) => q.eq('visitId', visit._id))
    .collect();
  const totalPrice = lines.reduce((sum, line) => sum + line.effectivePrice, 0);

  await ctx.db.patch(visit._id, {
    totalPrice,
    updatedAt: Date.now()
  });

  return totalPrice;
}

export async function recomputeInvoice(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  invoiceId: Id<'invoices'>,
  userId?: Id<'users'>
) {
  const invoice = await ctx.db.get(invoiceId);
  if (!invoice || invoice.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.INVOICE_NOT_FOUND);
  }
  const targetTotal = await computeInvoiceTargetTotal(ctx, invoice);
  const paymentsBefore = await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();
  const effectivePaidBefore = paymentsBefore.reduce(
    (sum, payment) => sum + payment.effectiveAmount,
    0
  );

  if (effectivePaidBefore > targetTotal) {
    const actorUserId = userId ?? paymentsBefore[0]?.createdBy;
    if (!actorUserId) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    await applyLifoRefund(
      ctx,
      clinicId,
      invoice._id,
      effectivePaidBefore - targetTotal,
      'invoice_recompute_delta',
      'invoice',
      actorUserId
    );
  }

  const paymentsAfter = await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();
  const refunds = await ctx.db
    .query('paymentRefunds')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();
  const paidAmount = paymentsAfter.reduce(
    (sum, payment) => sum + payment.effectiveAmount,
    0
  );
  const refundedAmount = refunds.reduce(
    (sum, refund) => sum + refund.amount,
    0
  );

  const nextInvoice = {
    ...invoice,
    totalAmount: targetTotal,
    paidAmount,
    refundedAmount,
    updatedAt: Date.now()
  };

  await ctx.db.patch(invoice._id, {
    totalAmount: nextInvoice.totalAmount,
    paidAmount: nextInvoice.paidAmount,
    refundedAmount: nextInvoice.refundedAmount,
    updatedAt: nextInvoice.updatedAt
  });
  await adjustOutstandingForInvoiceChange(ctx, invoice, nextInvoice);
  await refreshInvoiceSearchText(ctx, invoice._id);

  return { totalAmount: targetTotal, paidAmount, refundedAmount };
}

export async function recomputePatient(
  ctx: WriteCtx,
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
  const liveInvoices = invoices.filter(
    (invoice) => invoice.deletedAt === undefined
  );
  const liveVisits = visits.filter((visit) => visit.deletedAt === undefined);
  const lastVisitAt = liveVisits.reduce<number | undefined>((latest, visit) => {
    const candidate = visit.completedAt ?? visit.scheduledAt ?? visit.createdAt;
    if (latest === undefined || candidate > latest) {
      return candidate;
    }

    return latest;
  }, undefined);
  const balance = await getPatientLedgerBalance(ctx, patient._id);

  await ctx.db.patch(patient._id, {
    balance,
    totalInvoiced: liveInvoices.reduce(
      (sum, invoice) => sum + invoice.totalAmount,
      0
    ),
    totalPaid: liveInvoices.reduce(
      (sum, invoice) => sum + invoice.paidAmount,
      0
    ),
    totalUnpaid: liveInvoices.reduce(
      (sum, invoice) =>
        sum + Math.max(invoice.totalAmount - invoice.paidAmount, 0),
      0
    ),
    visitCount: liveVisits.length,
    lastVisitAt,
    updatedAt: Date.now()
  });
}
