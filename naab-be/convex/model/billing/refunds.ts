import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../clinical/common';
import { syncPaymentFactForPayment } from '../financialAggregates';
import { appendLedgerEntry } from './ledger';

export async function applyLifoRefund(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  invoiceId: Id<'invoices'>,
  refundAmount: number,
  reason: string,
  triggeredByEntity: string,
  userId: Id<'users'>
) {
  if (refundAmount <= 0) {
    return [];
  }

  const invoice = await ctx.db.get(invoiceId);
  if (!invoice || invoice.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.INVOICE_NOT_FOUND);
  }

  const payments = await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
    .collect();
  const ordered = [...payments].sort((left, right) => {
    if (left.paidAt !== right.paidAt) {
      return right.paidAt - left.paidAt;
    }

    return right._creationTime - left._creationTime;
  });

  let remaining = refundAmount;
  const refundIds: Id<'paymentRefunds'>[] = [];
  for (const payment of ordered) {
    if (remaining <= 0) {
      break;
    }
    if (payment.effectiveAmount <= 0) {
      continue;
    }

    const take = Math.min(remaining, payment.effectiveAmount);
    const createdAt = now();
    const refundId = await ctx.db.insert('paymentRefunds', {
      clinicId,
      invoiceId,
      paymentId: payment._id,
      patientId: payment.paidByPatientId,
      amount: take,
      reason,
      triggeredByEntity,
      userId,
      createdAt
    });
    refundIds.push(refundId);

    await ctx.db.patch(payment._id, {
      effectiveAmount: payment.effectiveAmount - take
    });
    const updatedPayment = await ctx.db.get(payment._id);
    if (updatedPayment) {
      await syncPaymentFactForPayment(ctx, updatedPayment);
    }

    await appendLedgerEntry(
      ctx,
      clinicId,
      payment.paidByPatientId,
      take,
      'refund_credit',
      'paymentRefund',
      refundId,
      userId
    );

    remaining -= take;
  }

  if (remaining > 0) {
    throw new AppError(ERROR_CODES.LEDGER_INCONSISTENCY);
  }

  return refundIds;
}
