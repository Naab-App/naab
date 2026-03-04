import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { PriceOverrideDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/price-override-dialog';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import { TreatmentDragOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { SidebarTreatmentsDnd } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabTeethDiagram } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

export type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

interface TabTeethDiagramProps {
  patientDetail: PatientDetailHook;
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const tabTeethDiagram = useTabTeethDiagram({
    patientDetail: props.patientDetail
  });

  return (
    <>
      <div className="flex h-full w-full flex-col overflow-hidden bg-background-surface">
        <DndContext
          sensors={tabTeethDiagram.sensors}
          collisionDetection={pointerWithin}
          onDragStart={tabTeethDiagram.handleDragStart}
          onDragEnd={tabTeethDiagram.handleDragEnd}
          onDragCancel={tabTeethDiagram.handleDragCancel}
        >
          <div className="flex flex-1 min-h-0">
            <SidebarVisits
              sidebarVisits={tabTeethDiagram.sidebarVisits}
              stockItemsMap={tabTeethDiagram.stockItemsMap}
              onSelectStockItem={tabTeethDiagram.handleSelectStockItem}
              onRemoveStockItem={tabTeethDiagram.handleRemoveStockItem}
              onUpdateStockItemQuantity={
                tabTeethDiagram.handleUpdateStockItemQuantity
              }
            />
            <div className="flex items-center flex-1 min-w-0 h-[calc(100vh-111px)] flex-col bg-background-default overflow-scroll hide-scrollbar [@media(min-height:700px)]:justify-center">
              <CenterPanel
                diagram={tabTeethDiagram.diagram}
                isDragActive={tabTeethDiagram.activeTreatment !== null}
                isToothDropDisabled={(toothNumber) =>
                  tabTeethDiagram.unavailableToothNumbers.has(toothNumber)
                }
              />
            </div>
            {!tabTeethDiagram.isMobile && (
              <SidebarTreatmentsDnd diagram={tabTeethDiagram.diagram} />
            )}
          </div>
          <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
            {tabTeethDiagram.activeTreatment && (
              <TreatmentDragOverlay
                treatment={tabTeethDiagram.activeTreatment}
              />
            )}
          </DragOverlay>
        </DndContext>
      </div>
      <PriceOverrideDialog diagram={tabTeethDiagram.diagram} />
    </>
  );
}
