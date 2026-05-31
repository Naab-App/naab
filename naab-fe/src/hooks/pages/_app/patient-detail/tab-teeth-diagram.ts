import { useCallback, useEffect, useMemo } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent
} from '@dnd-kit/core';
import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { DraggableTreatment } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { createTreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const TREATMENT_DRAG_MOUSE_DISTANCE_PX = 2;
const TREATMENT_DRAG_TOUCH_DELAY_MS = 100;
const TREATMENT_DRAG_TOUCH_TOLERANCE_PX = 6;

export interface VisitStockItem {
  id: string;
  stockItemId: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  maxQuantity?: number;
}

export type TabTeethDiagramHook = ReturnType<typeof useTabTeethDiagram>;

interface TabTeethDiagramPropsHook {
  patientDetail: PatientDetailHook;
}

export function useTabTeethDiagram(props: TabTeethDiagramPropsHook) {
  const diagram = useTeethDiagram(props.patientDetail);
  const sidebarVisits = useSidebarVisits({
    diagram,
    patientDetail: props.patientDetail,
    onFiltersChange: diagram.setVisitFilters
  });
  const { isMobile } = useBreakpoint();
  const registerTeethDiagramPage = usePageCapabilitiesStore(
    (state) => state.registerTeethDiagramPage
  );
  const unregisterTeethDiagramPage = usePageCapabilitiesStore(
    (state) => state.unregisterTeethDiagramPage
  );
  const hideToothNumbers = useUserPreferencesStore(
    (state) => state.appearance.hideToothNumbers
  );

  const treatmentDragStore = useMemo(() => createTreatmentDragStore(), []);

  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: TREATMENT_DRAG_MOUSE_DISTANCE_PX }
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: {
      delay: TREATMENT_DRAG_TOUCH_DELAY_MS,
      tolerance: TREATMENT_DRAG_TOUCH_TOLERANCE_PX
    }
  });
  const sensors = useSensors(pointerSensor, touchSensor);

  useEffect(() => {
    return () => {
      treatmentDragStore.clearActiveTreatment();
      document.body.style.cursor = '';
    };
  }, [treatmentDragStore]);

  const canPlaceTreatmentAtAnchor = useCallback(
    (toothNumber: number, treatment: DraggableTreatment) => {
      return diagram.canPlaceTreatmentAtTooth(treatment, toothNumber);
    },
    [diagram]
  );

  const getIsTreatmentDropDisabled = useCallback(
    (toothNumber: number) => {
      const activeTreatment = treatmentDragStore.getSnapshot().activeTreatment;
      if (!activeTreatment) {
        return false;
      }

      return !canPlaceTreatmentAtAnchor(toothNumber, activeTreatment);
    },
    [canPlaceTreatmentAtAnchor, treatmentDragStore]
  );

  useEffect(() => {
    registerTeethDiagramPage();

    return () => {
      unregisterTeethDiagramPage();
    };
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const treatment = event.active.data.current?.treatment as
        | DraggableTreatment
        | undefined;
      if (treatment) {
        treatmentDragStore.setActiveTreatment(treatment);
        document.body.style.cursor = 'grabbing';
      }
    },
    [treatmentDragStore]
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const activeTreatment = treatmentDragStore.getSnapshot().activeTreatment;
      if (!activeTreatment) {
        treatmentDragStore.clearPreview();

        return;
      }

      const overToothNumber = event.over?.data.current?.toothNumber as
        | number
        | undefined;

      if (
        !overToothNumber ||
        !canPlaceTreatmentAtAnchor(overToothNumber, activeTreatment)
      ) {
        treatmentDragStore.clearPreview();

        return;
      }

      const affectedToothNumbers = diagram.getPlacementToothNumbers(
        activeTreatment,
        overToothNumber
      );

      treatmentDragStore.setPreview(
        activeTreatment.color,
        new Set(affectedToothNumbers)
      );
    },
    [canPlaceTreatmentAtAnchor, diagram, treatmentDragStore]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      treatmentDragStore.clearActiveTreatment();
      document.body.style.cursor = '';

      const { active, over } = event;
      if (!active || !over) return;

      const treatment = active.data.current?.treatment as
        | DraggableTreatment
        | undefined;
      const toothNumber = over.data.current?.toothNumber as number | undefined;

      if (
        treatment &&
        toothNumber &&
        canPlaceTreatmentAtAnchor(toothNumber, treatment)
      ) {
        diagram.addTreatmentPlacement(treatment.id, toothNumber);
      }
    },
    [canPlaceTreatmentAtAnchor, diagram, treatmentDragStore]
  );

  const handleDragCancel = useCallback(() => {
    treatmentDragStore.clearActiveTreatment();
    document.body.style.cursor = '';
  }, [treatmentDragStore]);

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

  const stockItemsMap = useMemo(
    () =>
      diagram.visits.reduce(
        (acc, visit) => {
          const items =
            visit.stockItems?.map((s) => ({
              id: s.id,
              stockItemId: s.stockItemId,
              name: s.stockItemName,
              imageUrl: s.stockItemImageUrl,
              quantity: s.quantity
            })) ?? [];
          if (items.length > 0) {
            acc[visit.id] = items;
          }

          return acc;
        },
        {} as Record<string, VisitStockItem[]>
      ),
    [diagram.visits]
  );

  return {
    diagram,
    hideToothNumbers,
    sidebarVisits,
    isMobile,
    sensors,
    treatmentDragStore,
    getIsTreatmentDropDisabled,
    stockItemsMap,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
    handleSelectStockItem,
    handleRemoveStockItem,
    handleUpdateStockItemQuantity
  };
}
