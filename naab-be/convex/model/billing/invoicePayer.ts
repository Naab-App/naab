import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { requirePatient } from '../clinical/records';

type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export function getEffectiveBillingPatientId(
  invoice: Pick<Doc<'invoices'>, 'patientId' | 'billingPatientId'>
): Id<'patients'> {
  return invoice.billingPatientId ?? invoice.patientId;
}

export async function assertAllowedInvoicePayer(
  ctx: DbCtx,
  clinicId: Id<'clinics'>,
  invoice: Pick<Doc<'invoices'>, 'patientId'>,
  paidByPatientId: Id<'patients'>
): Promise<void> {
  const invoicePatient = await requirePatient(
    ctx,
    clinicId,
    invoice.patientId
  );

  if (paidByPatientId === invoicePatient._id) {
    return;
  }

  const family = invoicePatient.familyId
    ? await ctx.db.get(invoicePatient.familyId)
    : null;

  if (
    !family ||
    family.deletedAt !== undefined ||
    family.headPatientId !== paidByPatientId
  ) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }
}
