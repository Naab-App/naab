import { DndContext, pointerWithin } from '@dnd-kit/core';
import { CenterPanel } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import { TeethDiagramWorkspace } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace';
import { TreatmentDragOverlayLayer } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/treatment-drag-overlay-layer';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

interface TabTeethDiagramProps {
  tabTeethDiagram: TabTeethDiagramHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
}

interface TabTeethDiagramPartProps {
  tabTeethDiagram: TabTeethDiagramHook;
}

function TabTeethDiagramSidebar(props: TabTeethDiagramPartProps) {
  return (
    <SidebarVisits
      sidebarVisits={props.tabTeethDiagram.sidebarVisits}
      stockItemsMap={props.tabTeethDiagram.stockItemsMap}
    />
  );
}

function TabTeethDiagramCenter(props: TabTeethDiagramPartProps) {
  return (
    <CenterPanel
      diagram={props.tabTeethDiagram.diagram}
      treatmentDragStore={props.tabTeethDiagram.treatmentDragStore}
      getIsTreatmentDropDisabled={
        props.tabTeethDiagram.getIsTreatmentDropDisabled
      }
      showNumbers={!props.tabTeethDiagram.hideToothNumbers}
    />
  );
}

export function TabTeethDiagram(props: TabTeethDiagramProps) {
  const showSidebarInMainRow =
    !props.tabTeethDiagram.sidebarVisits.useDrawerMode;

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-background-surface">
      <DndContext
        sensors={props.tabTeethDiagram.sensors}
        collisionDetection={pointerWithin}
        onDragStart={props.tabTeethDiagram.handleDragStart}
        onDragEnd={props.tabTeethDiagram.handleDragEnd}
        onDragCancel={props.tabTeethDiagram.handleDragCancel}
      >
        <div className="flex min-h-0 flex-1">
          {showSidebarInMainRow ? (
            <TabTeethDiagramSidebar tabTeethDiagram={props.tabTeethDiagram} />
          ) : null}
          {props.tabTeethDiagram.isMobile ? (
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden bg-background-default hide-scrollbar [@media(min-height:700px)]:justify-center">
              {props.tabTeethDiagram.sidebarVisits.useDrawerMode ? (
                <TabTeethDiagramSidebar
                  tabTeethDiagram={props.tabTeethDiagram}
                />
              ) : null}
              <TabTeethDiagramCenter tabTeethDiagram={props.tabTeethDiagram} />
            </div>
          ) : (
            <TeethDiagramWorkspace
              diagram={props.tabTeethDiagram.diagram}
              sidebarVisits={props.tabTeethDiagram.sidebarVisits}
              stockItemsMap={props.tabTeethDiagram.stockItemsMap}
              onOpenStockDialog={props.onOpenStockDialog}
              onPrefetchEquipmentStockDialog={
                props.onPrefetchEquipmentStockDialog
              }
              standaloneTreatmentDialog={props.standaloneTreatmentDialog}
            >
              <TabTeethDiagramCenter tabTeethDiagram={props.tabTeethDiagram} />
            </TeethDiagramWorkspace>
          )}
        </div>
        <TreatmentDragOverlayLayer
          treatmentDragStore={props.tabTeethDiagram.treatmentDragStore}
        />
      </DndContext>
    </div>
  );
}
