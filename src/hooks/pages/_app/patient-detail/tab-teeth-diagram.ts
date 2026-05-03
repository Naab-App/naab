import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { useNavigate } from '@tanstack/react-router';
import type { DraggableTreatment } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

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
  const navigate = useNavigate();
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

  const [activeTreatment, setActiveTreatment] =
    useState<DraggableTreatment | null>(null);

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

  const resolveTargetVisitForDrop = useCallback(() => {
    if (diagram.selectedVisit) {
      return diagram.selectedVisit;
    }

    if (!diagram.selectedVisitId) {
      return diagram.visits.find((visit) => visit.status === 'draft') ?? null;
    }

    return (
      diagram.visits.find((visit) => visit.id === diagram.selectedVisitId) ??
      null
    );
  }, [diagram.selectedVisit, diagram.selectedVisitId, diagram.visits]);

  const canPlaceTreatmentOnTooth = useCallback(
    (toothNumber: number, treatmentId: string) => {
      const targetVisit = resolveTargetVisitForDrop();
      if (!targetVisit) return true;

      return !targetVisit.toothTreatments.some(
        (tt) => tt.toothNumber === toothNumber && tt.treatmentId === treatmentId
      );
    },
    [resolveTargetVisitForDrop]
  );

  const unavailableToothNumbers = useMemo(() => {
    if (!activeTreatment) return new Set<number>();

    const targetVisit = resolveTargetVisitForDrop();
    if (!targetVisit) return new Set<number>();

    return new Set<number>(
      targetVisit.toothTreatments
        .filter((tt) => tt.treatmentId === activeTreatment.id)
        .map((tt) => tt.toothNumber)
    );
  }, [activeTreatment, resolveTargetVisitForDrop]);

  useEffect(() => {
    registerTeethDiagramPage();

    return () => {
      unregisterTeethDiagramPage();
    };
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

  useEffect(() => {
    const selectedVisitId = diagram.selectedVisitId ?? undefined;
    if (
      !props.patientDetail.patientId ||
      diagram.visitIdFromUrl === selectedVisitId
    ) {
      return;
    }

    if (selectedVisitId?.startsWith('temp-')) {
      return;
    }

    // Visits auto-select defaults and newly-created visits in local state. Only
    // the visitId captured on page initialization can behave like a deep link.
    const isDeepLinkedToVisit = diagram.initialVisitIdFromUrl != null;
    if (
      props.patientDetail.activeTab !== 'teeth-diagram' &&
      !isDeepLinkedToVisit
    ) {
      return;
    }

    navigate({
      to: '/patients/$patientId',
      params: { patientId: props.patientDetail.patientId },
      search: (prev) => ({
        ...prev,
        tab: 'teeth-diagram',
        visitId: selectedVisitId
      }),
      replace: true
    });
  }, [
    diagram.selectedVisitId,
    diagram.initialVisitIdFromUrl,
    diagram.visitIdFromUrl,
    navigate,
    props.patientDetail.activeTab,
    props.patientDetail.patientId
  ]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const treatment = event.active.data.current?.treatment as
      | DraggableTreatment
      | undefined;
    if (treatment) {
      setActiveTreatment(treatment);
      document.body.style.cursor = 'grabbing';
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveTreatment(null);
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
        canPlaceTreatmentOnTooth(toothNumber, treatmentId)
      ) {
        diagram.addTreatmentToTooth(treatmentId, toothNumber);
      }
    },
    [canPlaceTreatmentOnTooth, diagram]
  );

  const handleDragCancel = useCallback(() => {
    setActiveTreatment(null);
    document.body.style.cursor = '';
  }, []);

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
    sidebarVisits,
    isMobile,
    activeTreatment,
    sensors,
    unavailableToothNumbers,
    stockItemsMap,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    handleSelectStockItem,
    handleRemoveStockItem,
    handleUpdateStockItemQuantity
  };
}
