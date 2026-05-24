import { useCallback } from 'react';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  clearTreatmentDragCursor,
  setTreatmentDragCursorGrabbing
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/treatment-drag-cursor';
import {
  readToothDropData,
  readTreatmentDragData
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/treatment-drag-data';
import type { TreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';

interface UseTreatmentDragHandlersOptions {
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (
    toothNumber: number,
    treatmentId: string
  ) => boolean;
  onAddTreatmentToTooth: (treatmentId: string, toothNumber: number) => void;
}

export function useTreatmentDragHandlers(
  options: UseTreatmentDragHandlersOptions
) {
  const clearActiveDrag = useCallback(() => {
    options.treatmentDragStore.clearActiveTreatment();
    clearTreatmentDragCursor();
  }, [options.treatmentDragStore]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const dragData = readTreatmentDragData(event.active.data.current);
      if (!dragData) {
        return;
      }

      options.treatmentDragStore.setActiveTreatment(dragData.treatment);
      setTreatmentDragCursorGrabbing();
    },
    [options.treatmentDragStore]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      clearActiveDrag();

      const { active, over } = event;
      if (!active || !over) {
        return;
      }

      const dragData = readTreatmentDragData(active.data.current);
      const dropData = readToothDropData(over.data.current);

      if (
        !dragData ||
        !dropData ||
        options.getIsTreatmentDropDisabled(
          dropData.toothNumber,
          dragData.treatmentId
        )
      ) {
        return;
      }

      options.onAddTreatmentToTooth(
        dragData.treatmentId,
        dropData.toothNumber
      );
    },
    [
      clearActiveDrag,
      options.getIsTreatmentDropDisabled,
      options.onAddTreatmentToTooth
    ]
  );

  const handleDragCancel = useCallback(() => {
    clearActiveDrag();
  }, [clearActiveDrag]);

  return {
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    clearActiveDrag
  };
}
