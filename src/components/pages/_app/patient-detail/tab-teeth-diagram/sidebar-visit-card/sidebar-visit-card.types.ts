import type { StockItemListItem } from '@/lib/convex/data/stock';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TFunction } from 'i18next';
import type { SidebarVisitCardHook } from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: () => Promise<void>;
  onPrefetchInvoice?: () => void;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onRemoveToothTreatment: (visitId: string, toothTreatmentId: string) => void;
  onSelectStockItem: (item: StockItemListItem, quantity: number) => void;
  onRemoveStockItem: (itemId: string) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  t: TFunction;
  locale: string;
  useVisits?: boolean;
  variant?: 'standalone' | 'nested';
}

export interface SidebarVisitCardSectionProps {
  sidebarVisitCardProps: SidebarVisitCardProps;
  sidebarVisitCard: SidebarVisitCardHook;
}
