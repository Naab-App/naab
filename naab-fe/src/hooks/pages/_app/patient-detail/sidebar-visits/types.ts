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
