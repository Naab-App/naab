import type { ReactNode } from 'react';
import {
  MemoizedTeethDiagramWorkspaceDateToolbar,
  UnselectedVisitDateToolbar
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace-date-toolbar';
import { MemoizedTeethDiagramWorkspaceVisitActions } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace-visit-actions';
import { SidebarTreatmentsDnd } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-treatments-dnd';
import { SidebarVisits } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits';
import type {
  TeethDiagramWorkspaceComponentProps,
  TeethDiagramWorkspaceHook
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace';
import { useTeethDiagramWorkspace } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/teeth-diagram-workspace';
import { cn } from '@/utils/common/cn';

interface TeethDiagramWorkspaceProps extends TeethDiagramWorkspaceComponentProps {
  children: ReactNode;
}

interface TeethDiagramWorkspaceViewProps {
  workspace: TeethDiagramWorkspaceHook;
  standaloneTreatmentDialog: TeethDiagramWorkspaceComponentProps['standaloneTreatmentDialog'];
  children: ReactNode;
}

function TeethDiagramWorkspaceView(props: TeethDiagramWorkspaceViewProps) {
  const workspace = props.workspace;

  return (
    <div
      className={cn(
        'm-2.5 flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-hidden rounded-lg border border-border-default bg-background-table-header p-4'
      )}
    >
      <div className="flex min-h-0 min-w-0 flex-1 gap-4">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background-default hide-scrollbar">
          {workspace.useVisits ? (
            workspace.selectedVisit ? (
              <MemoizedTeethDiagramWorkspaceDateToolbar
                visit={workspace.selectedVisit}
                dentists={workspace.toolbarDentists}
                branches={workspace.toolbarBranches}
                onUpdateVisit={workspace.onUpdateVisit}
                locale={workspace.locale}
                useVisits={workspace.useVisits}
                notScheduledLabel={workspace.notScheduledLabel}
                stockItems={workspace.stockItems}
              />
            ) : (
              <UnselectedVisitDateToolbar
                notScheduledLabel={workspace.notScheduledLabel}
              />
            )
          ) : null}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden">
            {workspace.useDrawerMode ? (
              <SidebarVisits
                sidebarVisits={workspace.sidebarVisits}
                stockItemsMap={workspace.stockItemsMap}
              />
            ) : null}
            {props.children}
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 shrink-0 basis-[274px] flex-col overflow-hidden">
          <div className="w-full shrink-0">
            <MemoizedTeethDiagramWorkspaceVisitActions
              visitActions={workspace.visitActionsProps}
            />
          </div>
          <div className="mt-4 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <SidebarTreatmentsDnd
              diagram={workspace.sidebarTreatmentsDiagram}
              layout="figma-panel"
              standaloneTreatmentDialog={props.standaloneTreatmentDialog}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeethDiagramWorkspace(props: TeethDiagramWorkspaceProps) {
  const workspace = useTeethDiagramWorkspace({
    diagram: props.diagram,
    sidebarVisits: props.sidebarVisits,
    stockItemsMap: props.stockItemsMap,
    onOpenStockDialog: props.onOpenStockDialog,
    onPrefetchEquipmentStockDialog: props.onPrefetchEquipmentStockDialog
  });

  return (
    <TeethDiagramWorkspaceView
      workspace={workspace}
      standaloneTreatmentDialog={props.standaloneTreatmentDialog}
    >
      {props.children}
    </TeethDiagramWorkspaceView>
  );
}
