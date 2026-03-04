import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PriceOverrideDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/price-override-dialog';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import type { DraggableTreatment } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { TreatmentDragOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarTreatmentsDnd } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useTeethDiagramPageStore } from '@/stores/teeth-diagram-page';

export interface VisitStockItem {
  id: string;
  stockItemId: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  maxQuantity?: number;
}

interface TabTeethDiagramProps {
  patientDetail: PatientDetailHook;
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const diagram = useTeethDiagram(props.patientDetail);
  const navigate = useNavigate();
  const { visitId: visitIdFromSearch } = useSearch({
    from: '/_app/patients_/$patientId'
  });
  const sidebarVisits = useSidebarVisits({
    diagram,
    patientDetail: props.patientDetail,
    onFiltersChange: diagram.setVisitFilters
  });
  const { isMobile } = useBreakpoint();
  const registerTeethDiagramPage = useTeethDiagramPageStore(
    (state) => state.register
  );
  const unregisterTeethDiagramPage = useTeethDiagramPageStore(
    (state) => state.unregister
  );

  const [activeTreatment, setActiveTreatment] =
    useState<DraggableTreatment | null>(null);

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 4 }
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 200, tolerance: 10 }
  });
  const sensors = useSensors(mouseSensor, touchSensor);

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
      visitIdFromSearch === selectedVisitId
    ) {
      return;
    }

    navigate({
      to: '/patients/$patientId',
      params: { patientId: props.patientDetail.patientId },
      search: {
        tab: 'teeth-diagram',
        visitId: selectedVisitId
      },
      replace: true
    });
  }, [
    diagram.selectedVisitId,
    navigate,
    props.patientDetail.patientId,
    visitIdFromSearch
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
        quantity,
        parseFloat(String(item.assetValue ?? 0))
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

  return (
    <>
      <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="flex flex-1 min-h-0">
            <SidebarVisits
              sidebarVisits={sidebarVisits}
              stockItemsMap={stockItemsMap}
              onSelectStockItem={handleSelectStockItem}
              onRemoveStockItem={handleRemoveStockItem}
              onUpdateStockItemQuantity={handleUpdateStockItemQuantity}
            />
            <div className="flex items-center flex-1 min-w-0 h-[calc(100vh-111px)] flex-col bg-background-default overflow-scroll hide-scrollbar [@media(min-height:700px)]:justify-center">
              <CenterPanel
                diagram={diagram}
                isDragActive={activeTreatment !== null}
                isToothDropDisabled={(toothNumber) =>
                  unavailableToothNumbers.has(toothNumber)
                }
              />
            </div>
            {!isMobile && <SidebarTreatmentsDnd diagram={diagram} />}
          </div>
          <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
            {activeTreatment && (
              <TreatmentDragOverlay treatment={activeTreatment} />
            )}
          </DragOverlay>
        </DndContext>
      </div>
      <PriceOverrideDialog diagram={diagram} />
    </>
  );
}
