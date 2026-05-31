import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import { TreatmentDragOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { TeethDiagramWorkspace } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import {
  type TreatmentDragStore,
  useTreatmentDragStoreSnapshot
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';

export type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

interface TabTeethDiagramProps {
  tabTeethDiagram: TabTeethDiagramHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
}

interface TreatmentDragOverlayLayerProps {
  treatmentDragStore: TreatmentDragStore;
}

function TreatmentDragOverlayLayer(props: TreatmentDragOverlayLayerProps) {
  const activeTreatment = useTreatmentDragStoreSnapshot(
    props.treatmentDragStore
  );

  return (
    <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
      {activeTreatment ? (
        <TreatmentDragOverlay treatment={activeTreatment} />
      ) : null}
    </DragOverlay>
  );
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const { tabTeethDiagram } = props;

  return (
    <>
      <div className="flex h-[calc(100dvh-111px)] w-full flex-col overflow-hidden bg-background-surface">
        <DndContext
          sensors={tabTeethDiagram.sensors}
          collisionDetection={pointerWithin}
          onDragStart={tabTeethDiagram.handleDragStart}
          onDragOver={tabTeethDiagram.handleDragOver}
          onDragEnd={tabTeethDiagram.handleDragEnd}
          onDragCancel={tabTeethDiagram.handleDragCancel}
        >
          <div className="flex flex-1 min-h-0">
            {!tabTeethDiagram.sidebarVisits.useDrawerMode ? (
              <SidebarVisits
                sidebarVisits={tabTeethDiagram.sidebarVisits}
                stockItemsMap={tabTeethDiagram.stockItemsMap}
              />
            ) : null}
            {tabTeethDiagram.isMobile ? (
              <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden bg-background-default hide-scrollbar [@media(min-height:700px)]:justify-center">
                {tabTeethDiagram.sidebarVisits.useDrawerMode ? (
                  <SidebarVisits
                    sidebarVisits={tabTeethDiagram.sidebarVisits}
                    stockItemsMap={tabTeethDiagram.stockItemsMap}
                  />
                ) : null}
                <CenterPanel
                  diagram={tabTeethDiagram.diagram}
                  treatmentDragStore={tabTeethDiagram.treatmentDragStore}
                  getIsTreatmentDropDisabled={
                    tabTeethDiagram.getIsTreatmentDropDisabled
                  }
                  showNumbers={!tabTeethDiagram.hideToothNumbers}
                />
              </div>
            ) : (
              <TeethDiagramWorkspace
                diagram={tabTeethDiagram.diagram}
                sidebarVisits={tabTeethDiagram.sidebarVisits}
                stockItemsMap={tabTeethDiagram.stockItemsMap}
                onSelectStockItem={tabTeethDiagram.handleSelectStockItem}
                onRemoveStockItem={tabTeethDiagram.handleRemoveStockItem}
                onUpdateStockItemQuantity={
                  tabTeethDiagram.handleUpdateStockItemQuantity
                }
                onOpenStockDialog={props.onOpenStockDialog}
                onPrefetchEquipmentStockDialog={
                  props.onPrefetchEquipmentStockDialog
                }
                standaloneTreatmentDialog={props.standaloneTreatmentDialog}
              >
                <CenterPanel
                  diagram={tabTeethDiagram.diagram}
                  treatmentDragStore={tabTeethDiagram.treatmentDragStore}
                  getIsTreatmentDropDisabled={
                    tabTeethDiagram.getIsTreatmentDropDisabled
                  }
                  showNumbers={!tabTeethDiagram.hideToothNumbers}
                />
              </TeethDiagramWorkspace>
            )}
          </div>
          <TreatmentDragOverlayLayer
            treatmentDragStore={tabTeethDiagram.treatmentDragStore}
          />
        </DndContext>
      </div>
    </>
  );
}
