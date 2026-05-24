import { useCallback, type Dispatch, type SetStateAction } from 'react';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import { generateTempVisitId } from '@/hooks/pages/_app/patient-detail/teeth-diagram/constants';
import { parseNumeric } from '@/utils/common/currency';

interface UseTeethDiagramStockHandlersOptions {
  setPendingChanges: Dispatch<SetStateAction<PendingChanges>>;
}

export function useTeethDiagramStockHandlers(
  options: UseTeethDiagramStockHandlersOptions
) {
  const addStockItem = useCallback(
    (
      visitId: string,
      stockItemId: string,
      stockItemName: string,
      stockItemImageUrl: string | null | undefined,
      quantity: number
    ) => {
      const tempId = generateTempVisitId();
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));
      options.setPendingChanges((prev) => ({
        ...prev,
        addStockItems: [
          ...prev.addStockItems,
          {
            tempId,
            visitId,
            stockItemId,
            stockItemName,
            stockItemImageUrl,
            quantity: normalizedQuantity
          }
        ]
      }));
    },
    [options.setPendingChanges]
  );

  const removeStockItem = useCallback(
    (_visitId: string, stockItemId: string) => {
      if (stockItemId.startsWith('temp-')) {
        options.setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.filter(
            (s) => s.tempId !== stockItemId
          )
        }));
      } else {
        options.setPendingChanges((prev) => ({
          ...prev,
          removeStockItemIds: [...prev.removeStockItemIds, stockItemId]
        }));
      }
    },
    [options.setPendingChanges]
  );

  const updateStockItemQuantity = useCallback(
    (_visitId: string, stockItemId: string, quantity: number) => {
      const normalizedQuantity = Math.max(1, parseNumeric(quantity));

      if (stockItemId.startsWith('temp-')) {
        options.setPendingChanges((prev) => ({
          ...prev,
          addStockItems: prev.addStockItems.map((s) =>
            s.tempId === stockItemId
              ? { ...s, quantity: normalizedQuantity }
              : s
          )
        }));
      } else {
        options.setPendingChanges((prev) => {
          const existing = prev.updateStockItems.find(
            (u) => u.id === stockItemId
          );
          if (existing) {
            return {
              ...prev,
              updateStockItems: prev.updateStockItems.map((u) =>
                u.id === stockItemId
                  ? { ...u, quantity: normalizedQuantity }
                  : u
              )
            };
          }

          return {
            ...prev,
            updateStockItems: [
              ...prev.updateStockItems,
              { id: stockItemId, quantity: normalizedQuantity }
            ]
          };
        });
      }
    },
    [options.setPendingChanges]
  );

  return {
    addStockItem,
    removeStockItem,
    updateStockItemQuantity
  };
}
