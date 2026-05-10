import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../clinical/common';
import { requirePatient } from '../clinical/records';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

export async function getPatientLedgerBalance(
  ctx: ReadCtx,
  patientId: Id<'patients'>
) {
  const entries = await ctx.db
    .query('patientLedger')
    .withIndex('by_patient_and_created_at', (q) => q.eq('patientId', patientId))
    .collect();

  if (entries.length === 0) {
    return 0;
  }

  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export async function appendLedgerEntry(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  amount: number,
  type: 'payment_credit' | 'refund_credit' | 'manual_adjustment',
  refType: string,
  refId: string,
  createdBy?: Id<'users'>
) {
  const patient = await requirePatient(ctx, clinicId, patientId);
  const currentBalance = await getPatientLedgerBalance(ctx, patient._id);
  const nextBalance = currentBalance + amount;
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

  await ctx.db.patch(patient._id, {
    balance: nextBalance,
    updatedAt: createdAt
  });

  return ledgerId;
}
