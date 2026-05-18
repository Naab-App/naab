import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

export interface VisitsListContentProps {
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap?: Record<string, VisitStockItem[]>;
}

export interface StableVisitCardActions {
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice: (invoice: InvoiceListItem) => Promise<void> | void;
  onAddVisit: () => void;
}
