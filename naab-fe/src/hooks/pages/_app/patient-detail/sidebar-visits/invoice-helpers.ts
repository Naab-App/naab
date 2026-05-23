import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { SidebarTreatmentPlanListItem } from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
import { getVisitCreatedTimestamp } from '@/hooks/pages/_app/patient-detail/sidebar-visits/visit-sorting';
import { parseNumeric } from '@/utils/common/currency';

export function createFallbackTreatmentPlan(
  planId: string,
  firstVisit: VisitResponse,
  title: string
): SidebarTreatmentPlanListItem {
  return {
    id: planId,
    patientId: firstVisit.patientId,
    organizationId: firstVisit.organizationId,
    title,
    invoice: null,
    visits: [],
    sortCreatedAt: firstVisit.createdAt,
    createdAt: firstVisit.createdAt,
    updatedAt: firstVisit.updatedAt
  };
}

function pickPrimaryInvoiceFromPlanVisits(
  diagramVisitsInPlan: VisitResponse[]
): { invoiceId: string | null; invoiceStatus: string | null } {
  const sorted = [...diagramVisitsInPlan].sort(
    (a, b) => getVisitCreatedTimestamp(a) - getVisitCreatedTimestamp(b)
  );

  for (const visit of sorted) {
    if (!visit.invoiceId) continue;
    const status = visit.invoiceStatus;
    if (status !== 'paid') {
      return { invoiceId: visit.invoiceId, invoiceStatus: status ?? null };
    }
  }

  for (const visit of sorted) {
    if (visit.invoiceId) {
      return {
        invoiceId: visit.invoiceId,
        invoiceStatus: visit.invoiceStatus ?? null
      };
    }
  }

  return { invoiceId: null, invoiceStatus: null };
}

function isInvoiceBillableVisitStatus(
  status: VisitResponse['status']
): boolean {
  return status === 'scheduled' || status === 'completed';
}

function sumVisitInvoicePaidAmounts(visits: VisitResponse[]): number {
  const paidByInvoiceId = new Map<string, number>();

  for (const visit of visits) {
    if (!visit.invoiceId) {
      continue;
    }

    if (paidByInvoiceId.has(visit.invoiceId)) {
      continue;
    }

    paidByInvoiceId.set(visit.invoiceId, visit.invoicePaidAmount ?? 0);
  }

  return Array.from(paidByInvoiceId.values()).reduce(
    (sum, paid) => sum + paid,
    0
  );
}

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

export interface BuildSidebarPaymentInvoiceOptions {
  invoiceId: string | null | undefined;
  invoiceNumber?: string | null;
  invoiceStatus?: string | null;
  patient: PatientDetailHook['patient'];
  visits: VisitResponse[];
  totalAmount: number | string;
  paidAmount?: number | string | null;
  treatmentPlan?: { id: string; title: string | null } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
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

  return invoice as unknown as InvoiceListItem;
}

export function resolveTreatmentPlanSidebarInvoice(
  plan: TreatmentPlanListItem,
  diagramVisitsInPlan: VisitResponse[]
): {
  invoiceId: string | null;
  invoiceStatus: string | null;
  invoicePaidAmount: number;
} {
  if (plan.invoice?.id) {
    return {
      invoiceId: plan.invoice.id,
      invoiceStatus: plan.invoice.status ?? null,
      invoicePaidAmount:
        plan.invoice.paidAmount != null
          ? parseNumeric(plan.invoice.paidAmount)
          : 0
    };
  }

  const primary = pickPrimaryInvoiceFromPlanVisits(diagramVisitsInPlan);

  return {
    invoiceId: primary.invoiceId,
    invoiceStatus: primary.invoiceStatus,
    invoicePaidAmount: sumVisitInvoicePaidAmounts(diagramVisitsInPlan)
  };
}

export function getTreatmentPlanSidebarTotalPrice(
  plan: TreatmentPlanListItem,
  diagramVisits: VisitResponse[]
): number {
  const invoiceTotal =
    plan.invoice?.totalAmount != null
      ? parseNumeric(plan.invoice.totalAmount)
      : null;

  if (invoiceTotal != null && invoiceTotal > 0) {
    return invoiceTotal;
  }

  const billableDiagramVisits = diagramVisits.filter((visit) =>
    isInvoiceBillableVisitStatus(visit.status)
  );
  const visitIds = new Set(billableDiagramVisits.map((visit) => visit.id));
  const sumFromPlanApi = plan.visits.reduce((sum, row) => {
    if (!visitIds.has(row.id)) {
      return sum;
    }

    if (!isInvoiceBillableVisitStatus(row.status)) {
      return sum;
    }

    return sum + parseNumeric(row.totalPrice);
  }, 0);

  if (sumFromPlanApi > 0) {
    return sumFromPlanApi;
  }

  const sumFromDiagramVisits = billableDiagramVisits.reduce(
    (sum, visit) => sum + parseNumeric(visit.totalPrice),
    0
  );

  if (sumFromDiagramVisits > 0) {
    return sumFromDiagramVisits;
  }

  return invoiceTotal ?? 0;
}
