import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { requirePatient } from '../clinical/records';

type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

/**
 * Effective payer for an invoice: service patient when billing is overridden to
 * them; otherwise the family head when the service patient belongs to a family,
 * else the service patient.
 */
export function getEffectiveBillingPatientId(
  invoice: Pick<Doc<'invoices'>, 'patientId' | 'billingPatientId'>,
  familyHeadPatientId: Id<'patients'> | null
): Id<'patients'> {
  if (invoice.billingPatientId === invoice.patientId) {
    return invoice.patientId;
  }

  return familyHeadPatientId ?? invoice.patientId;
}

/**
 * Payments may only be attributed to the invoice patient or their family head
 * (same rule as {@link api.invoices.updateBillingPatient}).
 */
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
