import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

function matchesClinic(
  row: { clinicId: Id<'clinics'>; deletedAt?: number },
  clinicId: Id<'clinics'>
): boolean {
  return row.clinicId === clinicId && row.deletedAt === undefined;
}

export async function requireFamily(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  familyId: Id<'families'>
): Promise<Doc<'families'>> {
  const family = await ctx.db.get(familyId);
  if (!family || !matchesClinic(family, clinicId)) {
    throw new AppError(ERROR_CODES.FAMILY_NOT_FOUND);
  }

  return family;
}

export async function requirePatient(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>
): Promise<Doc<'patients'>> {
  const patient = await ctx.db.get(patientId);
  if (!patient || !matchesClinic(patient, clinicId)) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }

  return patient;
}

export async function requireAllergy(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  allergyId: Id<'allergies'>
): Promise<Doc<'allergies'>> {
  const allergy = await ctx.db.get(allergyId);
  if (!allergy || !matchesClinic(allergy, clinicId)) {
    throw new AppError(ERROR_CODES.ALLERGY_NOT_FOUND);
  }

  return allergy;
}

export async function requireAttachment(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  attachmentId: Id<'patientAttachments'>
): Promise<Doc<'patientAttachments'>> {
  const attachment = await ctx.db.get(attachmentId);
  if (!attachment || !matchesClinic(attachment, clinicId)) {
    throw new AppError(ERROR_CODES.PATIENT_ATTACHMENT_NOT_FOUND);
  }

  return attachment;
}

export async function requireTreatment(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  treatmentId: Id<'treatments'>
): Promise<Doc<'treatments'>> {
  const treatment = await ctx.db.get(treatmentId);
  if (!treatment || !matchesClinic(treatment, clinicId)) {
    throw new AppError(ERROR_CODES.TREATMENT_NOT_FOUND);
  }

  return treatment;
}

export async function requireStockItem(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  stockItemId: Id<'stockItems'>
): Promise<Doc<'stockItems'>> {
  const stockItem = await ctx.db.get(stockItemId);
  if (!stockItem || !matchesClinic(stockItem, clinicId)) {
    throw new AppError(ERROR_CODES.STOCK_ITEM_NOT_FOUND);
  }

  return stockItem;
}

export async function requireTreatmentPlan(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  treatmentPlanId: Id<'treatmentPlans'>
): Promise<Doc<'treatmentPlans'>> {
  const plan = await ctx.db.get(treatmentPlanId);
  if (!plan || !matchesClinic(plan, clinicId)) {
    throw new AppError(ERROR_CODES.TREATMENT_PLAN_NOT_FOUND);
  }

  return plan;
}

export async function requireVisit(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  visitId: Id<'visits'>
): Promise<Doc<'visits'>> {
  const visit = await ctx.db.get(visitId);
  if (!visit || !matchesClinic(visit, clinicId)) {
    throw new AppError(ERROR_CODES.VISIT_NOT_FOUND);
  }

  return visit;
}

export async function requirePrescription(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  prescriptionId: Id<'prescriptions'>
): Promise<Doc<'prescriptions'>> {
  const prescription = await ctx.db.get(prescriptionId);
  if (!prescription || !matchesClinic(prescription, clinicId)) {
    throw new AppError(ERROR_CODES.PRESCRIPTION_NOT_FOUND);
  }

  return prescription;
}

export async function requirePrescriptionTemplate(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  templateId: Id<'prescriptionTemplates'>
): Promise<Doc<'prescriptionTemplates'>> {
  const template = await ctx.db.get(templateId);
  if (!template || !matchesClinic(template, clinicId)) {
    throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
  }

  return template;
}

export async function requireExpense(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  expenseId: Id<'expenses'>
): Promise<Doc<'expenses'>> {
  const expense = await ctx.db.get(expenseId);
  if (!expense || !matchesClinic(expense, clinicId)) {
    throw new AppError(ERROR_CODES.EXPENSE_NOT_FOUND);
  }

  return expense;
}

export async function requireInvoice(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  invoiceId: Id<'invoices'>
): Promise<Doc<'invoices'>> {
  const invoice = await ctx.db.get(invoiceId);
  if (!invoice || !matchesClinic(invoice, clinicId)) {
    throw new AppError(ERROR_CODES.INVOICE_NOT_FOUND);
  }

  return invoice;
}

export async function requirePayment(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  paymentId: Id<'payments'>
): Promise<Doc<'payments'>> {
  const payment = await ctx.db.get(paymentId);
  if (!payment || payment.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.PAYMENT_NOT_FOUND);
  }

  return payment;
}

export async function requireBranch(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  branchId: Id<'branches'>
): Promise<Doc<'branches'>> {
  const branch = await ctx.db.get(branchId);
  if (!branch || branch.clinicId !== clinicId || branch.deletedAt !== undefined) {
    throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
  }

  return branch;
}
