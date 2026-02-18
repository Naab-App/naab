import { useCallback, useMemo } from 'react';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export interface AddedTreatmentItem {
  id: string;
  toothTreatmentId: string;
  visitId: string;
  name: string;
  color: string;
  price: number;
}

interface UseToothPopoverContentOptions {
  toothNumber: number;
  diagram: TeethDiagramHook;
}

export function useToothPopoverContent(options: UseToothPopoverContentOptions) {
  const { toothNumber, diagram } = options;

  const addedTreatments = useMemo(() => {
    const items: AddedTreatmentItem[] = [];

    for (const v of diagram.visits) {
      if (v.status === 'completed' || v.status === 'cancelled') continue;
      for (const tt of v.toothTreatments) {
        if (tt.toothNumber === toothNumber) {
          items.push({
            id: tt.treatmentId,
            toothTreatmentId: tt.id,
            visitId: v.id,
            name: tt.treatmentName,
            color: tt.treatmentColor,
            price: tt.effectivePrice
          });
        }
      }
    }

    return items;
  }, [diagram.visits, toothNumber]);

  const handleRemoveTreatment = useCallback(
    (item: AddedTreatmentItem) => {
      diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
    },
    [diagram]
  );

  return {
    addedTreatments,
    handleRemoveTreatment,
    hasAddedTreatments: addedTreatments.length > 0
  };
}

export type ToothPopoverContentHook = ReturnType<typeof useToothPopoverContent>;
