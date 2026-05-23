import { useCallback } from 'react';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { DraggableTreatment } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import type { TreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

const TREATMENT_DRAG_MOUSE_DISTANCE_PX = 2;
const TREATMENT_DRAG_TOUCH_DELAY_MS = 100;
const TREATMENT_DRAG_TOUCH_TOLERANCE_PX = 6;

export function useTreatmentDragSensors() {
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: TREATMENT_DRAG_MOUSE_DISTANCE_PX }
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: {
      delay: TREATMENT_DRAG_TOUCH_DELAY_MS,
      tolerance: TREATMENT_DRAG_TOUCH_TOLERANCE_PX
    }
  });

  return useSensors(pointerSensor, touchSensor);
}

interface UseTreatmentDragHandlersOptions {
  treatmentDragStore: TreatmentDragStore;
  diagram: TeethDiagramHook;
  canPlaceTreatmentOnTooth: (
    toothNumber: number,
    treatmentId: string
  ) => boolean;
}

export function useTreatmentDragHandlers(
  options: UseTreatmentDragHandlersOptions
) {
  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const treatment = event.active.data.current?.treatment as
        | DraggableTreatment
        | undefined;
      if (treatment) {
        options.treatmentDragStore.setActiveTreatment(treatment);
        document.body.style.cursor = 'grabbing';
      }
    },
    [options.treatmentDragStore]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      options.treatmentDragStore.clearActiveTreatment();
      document.body.style.cursor = '';

      const { active, over } = event;
      if (!active || !over) return;

      const treatmentId = active.data.current?.treatmentId as
        | string
        | undefined;
      const toothNumber = over.data.current?.toothNumber as number | undefined;

      if (
        treatmentId &&
        toothNumber &&
        options.canPlaceTreatmentOnTooth(toothNumber, treatmentId)
      ) {
        options.diagram.addTreatmentToTooth(treatmentId, toothNumber);
      }
    },
    [options.canPlaceTreatmentOnTooth, options.diagram, options.treatmentDragStore]
  );

  const handleDragCancel = useCallback(() => {
    options.treatmentDragStore.clearActiveTreatment();
    document.body.style.cursor = '';
  }, [options.treatmentDragStore]);

  return {
    handleDragStart,
    handleDragEnd,
    handleDragCancel
  };
}
