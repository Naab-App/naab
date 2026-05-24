import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../../lib/time';
import { syncPaymentFactForPayment } from '../financialAggregates';
import { appendLedgerEntry } from './ledger';

type WriteCtx = Pick<MutationCtx, 'db'>;

export async function applyLifoRefund(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  invoiceId: Id<'invoices'>,
  refundAmount: number,
  reason: string,
  triggeredByEntity: string,
  userId: Id<'users'>
) {
  if (refundAmount <= 0) {
    return;
  }

  const payments = await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
    .collect();
  payments.sort((left, right) =>
    right.paidAt !== left.paidAt
      ? right.paidAt - left.paidAt
      : right._creationTime - left._creationTime
  );

  let remaining = refundAmount;
  const createdAt = now();

  for (const payment of payments) {
    if (remaining <= 0) {
      break;
    }
    if (payment.effectiveAmount <= 0) {
      continue;
    }

    const take = Math.min(remaining, payment.effectiveAmount);
    const effectiveAmount = payment.effectiveAmount - take;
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

    await ctx.db.patch(payment._id, { effectiveAmount });
    await syncPaymentFactForPayment(ctx, { ...payment, effectiveAmount });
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
}
