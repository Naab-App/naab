import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
import type { VisitResponse } from '@/lib/convex/data/visits';
import {
  getTimestamp,
  getVisitCreatedTimestamp
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/visit-time';
import type { SidebarTreatmentPlanListItem } from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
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

export function getTreatmentPlanCreatedTimestamp(
  plan: SidebarTreatmentPlanListItem,
  visits: VisitResponse[]
): number {
  const sortCreatedAt = getTimestamp(plan.sortCreatedAt);
  if (sortCreatedAt > 0) {
    return sortCreatedAt;
  }

  return visits.reduce((oldestCreatedAt, visit) => {
    const visitCreatedAt = getVisitCreatedTimestamp(visit);

    if (visitCreatedAt === 0) {
      return oldestCreatedAt;
    }

    return oldestCreatedAt === 0
      ? visitCreatedAt
      : Math.min(oldestCreatedAt, visitCreatedAt);
  }, getTimestamp(plan.createdAt));
}
