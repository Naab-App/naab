import { useCallback, useEffect, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { DragEndEvent, DragStartEvent, Modifier } from '@dnd-kit/core';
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
import { useTranslation } from 'react-i18next';
import { PriceOverrideDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/price-override-dialog';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import type { DraggableTreatment } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { TreatmentDragOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarTreatmentsDnd } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { Button } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useUnsavedChanges } from '@/hooks/common/use-unsaved-changes';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useSidebarVisits } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { useTeethDiagram } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useTeethDiagramPageStore } from '@/stores/teeth-diagram-page';

export interface VisitStockItem {
  stockItemId: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  maxQuantity?: number;
}

interface TabTeethDiagramProps {
  patientDetail: PatientDetailHook;
}

const DRAG_CIRCLE_OFFSET_X = -950;
const DRAG_CIRCLE_OFFSET_Y = 0;

const snapCenterToCursorWithOffset: Modifier = (args) => {
  const snapped = snapCenterToCursor(args);
  return {
    ...snapped,
    x: snapped.x + DRAG_CIRCLE_OFFSET_X,
    y: snapped.y + DRAG_CIRCLE_OFFSET_Y
  };
};

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const diagram = useTeethDiagram(props.patientDetail);
  const sidebarVisits = useSidebarVisits({
    diagram,
    patientDetail: props.patientDetail
  });
  const { t } = useTranslation();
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
    activationConstraint: { distance: 5 }
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 200, tolerance: 5 }
  });
  const sensors = useSensors(mouseSensor, touchSensor);

  useEffect(() => {
    registerTeethDiagramPage();

    return unregisterTeethDiagramPage;
  }, [registerTeethDiagramPage, unregisterTeethDiagramPage]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const treatment = event.active.data.current?.treatment as
      | DraggableTreatment
      | undefined;
    if (treatment) {
      setActiveTreatment(treatment);
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveTreatment(null);

      const { active, over } = event;
      if (!active || !over) return;

      const treatmentId = active.data.current?.treatmentId as
        | string
        | undefined;
      const toothNumber = over.data.current?.toothNumber as
        | number
        | undefined;

      if (treatmentId && toothNumber) {
        diagram.addTreatmentToTooth(treatmentId, toothNumber);
      }
    },
    [diagram]
  );

  const handleDragCancel = useCallback(() => {
    setActiveTreatment(null);
  }, []);

  const handleSelectStockItem = useCallback(
    (visitId: string, item: StockItemListItem) => {
      diagram.addStockItem(
        visitId,
        item.id,
        item.name,
        item.imageUrl,
        1,
        item.assetValue ?? 0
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

  const handleSave = useCallback(async () => {
    await diagram.batchSave().catch(() => null);
  }, [diagram]);

  const { dialog: unsavedChangesDialog } = useUnsavedChanges({
    isDirty: diagram.hasUnsavedChanges
  });

  const selectedStockIds = diagram.visits.reduce(
    (acc, visit) => {
      const stockIds = new Set(
        visit.stockItems?.map((s) => s.stockItemId) ?? []
      );
      if (stockIds.size > 0) {
        acc[visit.id] = stockIds;
      }

      return acc;
    },
    {} as Record<string, Set<string>>
  );

  const stockItemsMap = diagram.visits.reduce(
    (acc, visit) => {
      const items =
        visit.stockItems?.map((s) => ({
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
              selectedStockIds={selectedStockIds}
              onSelectStockItem={handleSelectStockItem}
              onRemoveStockItem={handleRemoveStockItem}
            />
            <div className="flex flex-1 min-w-0 flex-col border-s border-border-default/60 bg-background-default">
              <div className="flex-1 min-h-0 overflow-auto">
                <CenterPanel
                  diagram={diagram}
                  isDragActive={activeTreatment !== null}
                />
              </div>
            </div>
            {!isMobile && <SidebarTreatmentsDnd diagram={diagram} />}
          </div>
          <DragOverlay
            dropAnimation={null}
            modifiers={[snapCenterToCursorWithOffset]}
          >
            {activeTreatment && (
              <TreatmentDragOverlay treatment={activeTreatment} />
            )}
          </DragOverlay>
        </DndContext>
        <div className="flex shrink-0 justify-end gap-2 border-t border-border-default/60 bg-background-base px-4 py-3.5">
          {diagram.hasUnsavedChanges && (
            <Button
              variant="outline"
              onClick={diagram.discardChanges}
              disabled={diagram.isSaving}
            >
              {t('common.discard')}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              void handleSave();
            }}
            loading={diagram.isSaving}
            disabled={!diagram.hasUnsavedChanges}
          >
            {t('teethDiagram.save')}
          </Button>
        </div>
      </div>
      {diagram.priceOverrideDialog && <PriceOverrideDialog diagram={diagram} />}
      {unsavedChangesDialog}
    </>
  );
}
