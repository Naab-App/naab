import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { TreatmentPlanListItem } from '@/lib/convex/data/treatment-plans';
import type { VisitListFilters, VisitResponse } from '@/lib/convex/data/visits';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export type SidebarTreatmentPlanListItem = TreatmentPlanListItem & {
  sortCreatedAt?: string;
};

export type VisitFilter = 'mine' | 'unpaid' | 'paid' | 'partial';

export type SidebarListItem =
  | {
      type: 'visit';
      visit: VisitResponse;
      paymentInvoice: InvoiceListItem | null;
    }
  | {
      type: 'treatment-plan';
      plan: SidebarTreatmentPlanListItem;
      renderId: string;
      visits: VisitResponse[];
      totalPrice: number;
      invoiceId: string | null;
      invoiceStatus: string | null;
      invoicePaidAmount: number;
      paymentInvoice: InvoiceListItem | null;
      canViewInvoice: boolean;
    };

export interface SidebarVisitsPropsHook {
  diagram: TeethDiagramHook;
  patientDetail: PatientDetailHook;
  onFiltersChange: (filters: VisitListFilters) => void;
}

export interface PendingDeleteTreatmentPlan {
  planId: string;
  title: string;
  invoicePaidAmount: number;
  visitIds: string[];
}

export const VISIT_NOTIFICATION_HIGHLIGHT_MS = 2200;
export const TREATMENT_PLAN_HIGHLIGHT_MS = 2200;
export const CREATED_TREATMENT_PLAN_VISIT_DURATION_MS = 15 * 60 * 1000;
export const VISITS_DRAWER_MODE_MAX_WIDTH_PX = 1450;
