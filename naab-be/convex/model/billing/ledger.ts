import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../../lib/time';
import { requirePatient } from '../clinical/records';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export async function getPatientLedgerBalance(
  ctx: ReadCtx,
  patientId: Id<'patients'>
) {
  const latest = await ctx.db
    .query('patientLedger')
    .withIndex('by_patient_and_created_at', (q) => q.eq('patientId', patientId))
    .order('desc')
    .first();

  return latest?.balanceAfter ?? 0;
}

export async function appendLedgerEntry(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  amount: number,
  type: 'payment_credit' | 'refund_credit' | 'manual_adjustment',
  refType: string,
  refId: string,
  createdBy?: Id<'users'>
) {
  const patient = await requirePatient(ctx, clinicId, patientId);
  const nextBalance = patient.balance + amount;
  if (nextBalance < 0 && type !== 'manual_adjustment') {
    throw new AppError(ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE);
  }

  const createdAt = now();
  const ledgerId = await ctx.db.insert('patientLedger', {
    clinicId,
    patientId,
    amount,
    balanceAfter: nextBalance,
    type,
    refType,
    refId,
    createdBy,
    createdAt
  });
  await ctx.db.patch(patientId, {
    balance: nextBalance,
    updatedAt: createdAt
  });

  return ledgerId;
}
