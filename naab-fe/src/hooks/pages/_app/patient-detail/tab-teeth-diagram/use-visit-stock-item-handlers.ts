import { useCallback } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export function useVisitStockItemHandlers(diagram: TeethDiagramHook) {
  const handleSelectStockItem = useCallback(
    (visitId: string, item: StockItemListItem, quantity: number) => {
      diagram.addStockItem(
        visitId,
        item.id,
        item.name,
        item.imageUrl,
        quantity
      );
    },
    [diagram]
  );

  const handleRemoveStockItem = useCallback(
    (visitId: string, itemId: string) => {
      diagram.removeStockItem(visitId, itemId);
    },
    [diagram]
  );

  const handleUpdateStockItemQuantity = useCallback(
    (visitId: string, stockItemId: string, quantity: number) => {
      diagram.updateStockItemQuantity(visitId, stockItemId, quantity);
    },
    [diagram]
  );

  return {
    handleSelectStockItem,
    handleRemoveStockItem,
    handleUpdateStockItemQuantity
  };
}
