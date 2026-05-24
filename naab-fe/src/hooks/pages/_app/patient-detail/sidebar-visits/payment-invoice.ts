import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { BuildSidebarPaymentInvoiceOptions } from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { parseNumeric } from '@/utils/common/currency';

function resolveInvoiceStatus(
  invoiceStatus: string | null | undefined,
  totalAmount: number,
  paidAmount: number
): InvoiceListItem['status'] {
  if (
    invoiceStatus === 'pending' ||
    invoiceStatus === 'partial' ||
    invoiceStatus === 'paid'
  ) {
    return invoiceStatus;
  }

  if (totalAmount > 0 && paidAmount >= totalAmount) {
    return 'paid';
  }

  if (paidAmount > 0) {
    return 'partial';
  }

  return 'pending';
}

function buildInvoicePatientSummary(
  patient: PatientDetailHook['patient'],
  fallbackPatientId: string
) {
  return {
    id: patient.id || fallbackPatientId,
    fullName: patient.fullName || patient.name || '-',
    address: patient.address ?? null,
    availableBalance: Math.max(parseNumeric(patient.availableBalance), 0)
  };
}

function buildInvoiceVisitSummary(visit: VisitResponse) {
  return {
    id: visit.id,
    dentistId: visit.dentistId,
    branchId: visit.branchId,
    branchName: null,
    title: visit.title ?? null,
    status: visit.status,
    scheduledAt: visit.scheduledAt ?? undefined,
    startTime: visit.scheduledAt,
    endTime: visit.endTime,
    totalPrice: String(visit.totalPrice),
    dentistName: visit.dentistName,
    isDentistArchived: visit.isDentistArchived,
    commissionRate: null,
    notes: visit.notes ?? null,
    createdAt: visit.createdAt,
    updatedAt: visit.updatedAt
  };
}

function buildInvoiceTreatmentRows(visits: VisitResponse[]) {
  const rows = new Map<
    string,
    {
      id: string;
      treatmentName: string;
      toothNumber: number;
      effectivePrice: number;
      quantity: number;
    }
  >();

  for (const visit of visits) {
    for (const treatment of visit.toothTreatments) {
      const key = treatment.treatmentId || treatment.id;
      const existing = rows.get(key);
      if (existing) {
        existing.effectivePrice += parseNumeric(treatment.effectivePrice);
        existing.quantity += 1;

        continue;
      }

      rows.set(key, {
        id: key,
        treatmentName: treatment.treatmentName,
        toothNumber: treatment.toothNumber,
        effectivePrice: parseNumeric(treatment.effectivePrice),
        quantity: 1
      });
    }
  }

  return Array.from(rows.values()).map((row) => ({
    ...row,
    effectivePrice: String(row.effectivePrice)
  }));
}

export function buildSidebarPaymentInvoice(
  options: BuildSidebarPaymentInvoiceOptions
): InvoiceListItem | null {
  const primaryVisit = options.visits[0];
  if (!options.invoiceId || !primaryVisit) {
    return null;
  }

  const totalAmount = Math.max(parseNumeric(options.totalAmount), 0);
  const paidAmount = Math.max(parseNumeric(options.paidAmount), 0);
  const balance = Math.max(0, totalAmount - paidAmount);
  const patient = buildInvoicePatientSummary(
    options.patient,
    primaryVisit.patientId
  );
  const visitSummaries = options.visits.map(buildInvoiceVisitSummary);
  const primaryVisitSummary = visitSummaries[0] ?? null;
  const isTreatmentPlanInvoice = !!options.treatmentPlan;
  const invoiceNumber = options.invoiceNumber?.trim() || '-';
  const createdAt = options.createdAt ?? primaryVisit.createdAt;
  const updatedAt = options.updatedAt ?? primaryVisit.updatedAt;
  const title =
    options.treatmentPlan?.title ??
    primaryVisit.title ??
    (isTreatmentPlanInvoice ? 'Treatment plan invoice' : 'Visit invoice');

  const invoice = {
    id: options.invoiceId,
    invoiceNumber,
    patientId: primaryVisit.patientId,
    dentistId: primaryVisit.dentistId,
    organizationId: primaryVisit.organizationId,
    visitId: isTreatmentPlanInvoice ? null : primaryVisit.id,
    treatmentPlanId: options.treatmentPlan?.id ?? null,
    title,
    totalAmount: String(totalAmount),
    paidAmount: String(paidAmount),
    balance: String(balance),
    status: resolveInvoiceStatus(
      options.invoiceStatus,
      totalAmount,
      paidAmount
    ),
    billingTargetType: isTreatmentPlanInvoice ? 'treatment_plan' : 'visit',
    patient,
    billingPatient: patient,
    familyHeadPatient: null,
    billingPatientOverrideId: null,
    branchName: null,
    visitDetails: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistName: primaryVisitSummary.dentistName,
          branchName: primaryVisitSummary.branchName
        }
      : null,
    visit: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistId: primaryVisit.dentistId,
          dentistName: primaryVisitSummary.dentistName,
          commissionRate: null,
          startTime: primaryVisitSummary.startTime,
          scheduledAt: primaryVisit.scheduledAt ?? null,
          branchName: primaryVisitSummary.branchName,
          notes: primaryVisit.notes ?? null
        }
      : null,
    treatmentPlan: options.treatmentPlan
      ? {
          id: options.treatmentPlan.id,
          title: options.treatmentPlan.title
        }
      : null,
    visits: visitSummaries,
    treatments: buildInvoiceTreatmentRows(options.visits),
    payments: [],
    totalDurationMinutes: 0,
    createdAt,
    updatedAt
  };

  return invoice as InvoiceListItem;
}
