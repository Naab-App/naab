import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { requirePatient } from '../clinical/records';

type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export const getEffectiveBillingPatientId = (
  invoice: Pick<Doc<'invoices'>, 'patientId' | 'billingPatientId'>
): Id<'patients'> => invoice.billingPatientId ?? invoice.patientId;

export async function assertAllowedInvoicePayer(
  ctx: DbCtx,
  clinicId: Id<'clinics'>,
  invoice: Pick<Doc<'invoices'>, 'patientId'>,
  paidByPatientId: Id<'patients'>
): Promise<void> {
  if (paidByPatientId === invoice.patientId) return;

  const patient = await requirePatient(ctx, clinicId, invoice.patientId);
  const family = patient.familyId ? await ctx.db.get(patient.familyId) : null;

  if (
    family &&
    family.deletedAt === undefined &&
    family.headPatientId === paidByPatientId
  ) {
    return;
  }

  throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
}
