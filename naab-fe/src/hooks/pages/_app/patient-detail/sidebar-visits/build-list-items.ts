import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { isOptimisticTreatmentPlanId } from '@/lib/convex/data/treatment-plans/optimistics';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  buildSidebarPaymentInvoice,
  createFallbackTreatmentPlan,
  getTreatmentPlanSidebarTotalPrice,
  resolveTreatmentPlanSidebarInvoice
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/invoice-helpers';
import type {
  SidebarListItem,
  SidebarTreatmentPlanListItem
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';
import {
  compareVisitsByStartTime,
  getSidebarListItemCreatedTimestamp,
  getVisitCreatedTimestamp
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/visit-sorting';

interface BuildSidebarListItemsOptions {
  sortedVisits: VisitResponse[];
  treatmentPlans: TreatmentPlanListItem[];
  serverCreatedTreatmentPlans: SidebarTreatmentPlanListItem[];
  patient: PatientDetailHook['patient'];
  treatmentPlanRenderIdByPlanId: Map<string, string>;
  canViewInvoiceForVisits: (visits: VisitResponse[]) => boolean;
  fallbackTreatmentPlanTitle: string;
  optimisticTreatmentPlanTitle: string;
}

export function buildSidebarListItems(
  options: BuildSidebarListItemsOptions
): SidebarListItem[] {
  const treatmentPlanById = new Map(
    options.treatmentPlans.map((plan) => [plan.id, plan])
  );

  for (const plan of options.serverCreatedTreatmentPlans) {
    if (!treatmentPlanById.has(plan.id)) {
      treatmentPlanById.set(plan.id, plan);
    }
  }

  const standaloneItems: SidebarListItem[] = [];
  const groupedVisits = new Map<string, VisitResponse[]>();

  for (const visit of options.sortedVisits) {
    const treatmentPlanId = visit.treatmentPlanId;

    if (!treatmentPlanId) {
      standaloneItems.push({
        type: 'visit',
        visit,
        paymentInvoice: buildSidebarPaymentInvoice({
          invoiceId: visit.invoiceId,
          invoiceStatus: visit.invoiceStatus,
          patient: options.patient,
          visits: [visit],
          totalAmount: visit.totalPrice,
          paidAmount: visit.invoicePaidAmount,
          createdAt: visit.createdAt,
          updatedAt: visit.updatedAt
        })
      });
      continue;
    }

    const existingVisits = groupedVisits.get(treatmentPlanId) ?? [];
    existingVisits.push(visit);
    groupedVisits.set(treatmentPlanId, existingVisits);
  }

  const treatmentPlanItems = Array.from(groupedVisits.entries()).map(
    ([planId, visits]) => {
      const sortedPlanVisits = [...visits].sort(compareVisitsByStartTime);
      const fallbackSeedVisit =
        [...visits].sort(
          (a, b) => getVisitCreatedTimestamp(a) - getVisitCreatedTimestamp(b)
        )[0] ?? sortedPlanVisits[0];
      const renderId =
        options.treatmentPlanRenderIdByPlanId.get(planId) ?? planId;
      const fallbackTitle = isOptimisticTreatmentPlanId(planId)
        ? options.optimisticTreatmentPlanTitle
        : options.fallbackTreatmentPlanTitle;
      const resolvedPlan =
        treatmentPlanById.get(planId) ??
        createFallbackTreatmentPlan(planId, fallbackSeedVisit, fallbackTitle);

      const planInvoice = resolveTreatmentPlanSidebarInvoice(
        resolvedPlan,
        sortedPlanVisits
      );
      const canViewInvoice = options.canViewInvoiceForVisits(sortedPlanVisits);

      const totalPrice = getTreatmentPlanSidebarTotalPrice(
        resolvedPlan,
        sortedPlanVisits
      );
      const paymentInvoice = buildSidebarPaymentInvoice({
        invoiceId: planInvoice.invoiceId,
        invoiceNumber: resolvedPlan.invoice?.invoiceNumber ?? null,
        invoiceStatus: planInvoice.invoiceStatus,
        patient: options.patient,
        visits: sortedPlanVisits,
        totalAmount: totalPrice,
        paidAmount: planInvoice.invoicePaidAmount,
        treatmentPlan: {
          id: resolvedPlan.id,
          title: resolvedPlan.title ?? null
        },
        createdAt: resolvedPlan.invoice?.createdAt ?? resolvedPlan.createdAt,
        updatedAt: resolvedPlan.invoice?.updatedAt ?? resolvedPlan.updatedAt
      });

      return {
        type: 'treatment-plan' as const,
        plan: resolvedPlan,
        renderId,
        visits: sortedPlanVisits,
        totalPrice,
        invoiceId: planInvoice.invoiceId,
        invoiceStatus: planInvoice.invoiceStatus,
        invoicePaidAmount: planInvoice.invoicePaidAmount,
        paymentInvoice,
        canViewInvoice
      };
    }
  );

  return [...standaloneItems, ...treatmentPlanItems].sort(
    (a, b) =>
      getSidebarListItemCreatedTimestamp(b) -
      getSidebarListItemCreatedTimestamp(a)
  );
}
