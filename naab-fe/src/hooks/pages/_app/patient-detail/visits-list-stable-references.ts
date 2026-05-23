import type {
  StableVisitCardActions,
  VisitsListContentProps
} from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { areArraysEqual } from '@/utils/common/arrays';

const EMPTY_VISIT_STOCK_ITEMS: VisitStockItem[] = [];

function areVisitStockItemsEqual(
  left: VisitStockItem[],
  right: VisitStockItem[]
): boolean {
  return areArraysEqual(left, right, (leftItem, rightItem) => {
    if (!rightItem) {
      return false;
    }

    return (
      leftItem.id === rightItem.id &&
      leftItem.stockItemId === rightItem.stockItemId &&
      leftItem.name === rightItem.name &&
      (leftItem.imageUrl ?? null) === (rightItem.imageUrl ?? null) &&
      leftItem.quantity === rightItem.quantity &&
      (leftItem.maxQuantity ?? null) === (rightItem.maxQuantity ?? null)
    );
  });
}

interface VisitCardActionRefs {
  visitById: Map<string, VisitResponse>;
  selectVisit: (visitId: string) => void;
  handleRequestDelete: VisitsListContentProps['sidebarVisits']['handleRequestDelete'];
  handlePayInvoice: VisitsListContentProps['sidebarVisits']['handlePayInvoice'];
  createTreatmentPlanFromVisit: (
    visitId: string
  ) => Promise<void> | void;
}

export function createVisitsListStableReferences() {
  const stableVisitStockItems = new Map<string, VisitStockItem[]>();
  const stableVisitCardActions = new Map<string, StableVisitCardActions>();

  return {
    getStableStockItems(
      visitId: string,
      stockItemsMap: Record<string, VisitStockItem[]> | undefined
    ): VisitStockItem[] {
      const nextStockItems = stockItemsMap?.[visitId] ?? EMPTY_VISIT_STOCK_ITEMS;
      const previousStockItems = stableVisitStockItems.get(visitId);

      if (
        previousStockItems &&
        areVisitStockItemsEqual(previousStockItems, nextStockItems)
      ) {
        return previousStockItems;
      }

      stableVisitStockItems.set(visitId, nextStockItems);

      return nextStockItems;
    },
    getVisitCardActions(
      visitId: string,
      refs: VisitCardActionRefs
    ): StableVisitCardActions {
      const existingActions = stableVisitCardActions.get(visitId);

      if (existingActions) {
        return existingActions;
      }

      const nextActions: StableVisitCardActions = {
        onSelect: () => {
          refs.selectVisit(visitId);
        },
        onDelete: () => {
          const visit = refs.visitById.get(visitId);

          if (!visit) {
            return;
          }

          refs.handleRequestDelete(visit);
        },
        onPayInvoice: (invoice) => {
          refs.handlePayInvoice(invoice);
        },
        onAddVisit: () => {
          void refs.createTreatmentPlanFromVisit(visitId);
        }
      };

      stableVisitCardActions.set(visitId, nextActions);

      return nextActions;
    }
  };
}
