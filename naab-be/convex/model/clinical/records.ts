import type { Doc, Id, TableNames } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES, type ErrorCode } from '../../lib/errors';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

type ClinicRow = {
  clinicId: Id<'clinics'>;
  deletedAt?: number;
};

async function requireClinicDoc<T extends TableNames>(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  id: Id<T>,
  notFound: ErrorCode
): Promise<Doc<T>> {
  const doc = await ctx.db.get(id);
  if (!doc) {
    throw new AppError(notFound);
  }
  const row = doc as Doc<T> & ClinicRow;
  if (row.clinicId !== clinicId || row.deletedAt !== undefined) {
    throw new AppError(notFound);
  }

  return doc;
}

function clinicRecord<T extends TableNames>(notFound: ErrorCode) {
  return (
    ctx: ReadCtx,
    clinicId: Id<'clinics'>,
    id: Id<T>
  ): Promise<Doc<T>> => requireClinicDoc(ctx, clinicId, id, notFound);
}

export const requireFamily = clinicRecord<'families'>(ERROR_CODES.FAMILY_NOT_FOUND);
export const requirePatient = clinicRecord<'patients'>(ERROR_CODES.PATIENT_NOT_FOUND);
export const requireAllergy = clinicRecord<'allergies'>(ERROR_CODES.ALLERGY_NOT_FOUND);
export const requireAttachment = clinicRecord<'patientAttachments'>(
  ERROR_CODES.PATIENT_ATTACHMENT_NOT_FOUND
);
export const requireTreatment = clinicRecord<'treatments'>(ERROR_CODES.TREATMENT_NOT_FOUND);
export const requireStockItem = clinicRecord<'stockItems'>(ERROR_CODES.STOCK_ITEM_NOT_FOUND);
export const requireTreatmentPlan = clinicRecord<'treatmentPlans'>(
  ERROR_CODES.TREATMENT_PLAN_NOT_FOUND
);
export const requireVisit = clinicRecord<'visits'>(ERROR_CODES.VISIT_NOT_FOUND);
export const requirePrescription = clinicRecord<'prescriptions'>(
  ERROR_CODES.PRESCRIPTION_NOT_FOUND
);
export const requirePrescriptionTemplate = clinicRecord<'prescriptionTemplates'>(
  ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND
);
export const requireInvoice = clinicRecord<'invoices'>(ERROR_CODES.INVOICE_NOT_FOUND);
export const requirePayment = clinicRecord<'payments'>(ERROR_CODES.PAYMENT_NOT_FOUND);
export const requireBranch = clinicRecord<'branches'>(ERROR_CODES.BRANCH_NOT_FOUND);
