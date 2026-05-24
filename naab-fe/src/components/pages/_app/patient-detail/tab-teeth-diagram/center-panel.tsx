import type { ReactNode } from 'react';
import { memo, useCallback } from 'react';
import { TeethSchema } from '@/components/common/teeth-schema/teeth-schema';
import { CenterPanelToothSlot } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/center-panel-tooth-slot';
import { useCenterPanel } from '@/hooks/pages/_app/patient-detail/center-panel';
import type { TreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (
    toothNumber: number,
    treatmentId: string
  ) => boolean;
  showNumbers?: boolean;
}

function CenterPanelComponent(props: CenterPanelProps) {
  const centerPanel = useCenterPanel({ diagram: props.diagram });

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode) => {
      const toothSlotState = centerPanel.getToothSlotState(toothNumber);

      return (
        <CenterPanelToothSlot
          key={toothNumber}
          toothNumber={toothNumber}
          toothElement={toothElement}
          diagram={props.diagram}
          treatmentDragStore={props.treatmentDragStore}
          getIsTreatmentDropDisabled={props.getIsTreatmentDropDisabled}
          canOpenToothSheet={toothSlotState.canOpenToothSheet}
          isPopoverOpen={toothSlotState.isPopoverOpen}
          isMobile={centerPanel.isMobile}
          translate={centerPanel.translate}
          onPopoverOpenChange={(isOpen) =>
            centerPanel.handlePopoverOpenChange(toothNumber, isOpen)
          }
          onClosePopover={centerPanel.closePopover}
        />
      );
    },
    [
      centerPanel.closePopover,
      centerPanel.getToothSlotState,
      centerPanel.handlePopoverOpenChange,
      centerPanel.isMobile,
      centerPanel.translate,
      props.diagram,
      props.getIsTreatmentDropDisabled,
      props.treatmentDragStore
    ]
  );

  return (
    <div className="relative flex h-full w-full min-h-0 min-w-0 flex-col items-center justify-center overflow-auto p-4 hide-scrollbar">
      <TeethSchema
        selectedTooth={centerPanel.openPopoverTooth}
        onToothSelect={props.diagram.selectTooth}
        teethData={centerPanel.teethData}
        treatmentCatalogMap={centerPanel.treatmentCatalogMap}
        dentition={props.diagram.activeDentition}
        getToothHasHoverEffect={centerPanel.toothHasTreatments}
        renderToothWrapper={renderToothWrapper}
        showNumbers={props.showNumbers ?? true}
      />
    </div>
  );
}

function areCenterPanelPropsEqual(
  previousProps: CenterPanelProps,
  nextProps: CenterPanelProps
): boolean {
  return (
    previousProps.showNumbers === nextProps.showNumbers &&
    previousProps.treatmentDragStore === nextProps.treatmentDragStore &&
    previousProps.getIsTreatmentDropDisabled ===
      nextProps.getIsTreatmentDropDisabled &&
    previousProps.diagram.selectedToothNumber ===
      nextProps.diagram.selectedToothNumber &&
    previousProps.diagram.selectTooth === nextProps.diagram.selectTooth &&
    previousProps.diagram.activeDentition ===
      nextProps.diagram.activeDentition &&
    previousProps.diagram.toothTreatmentMap ===
      nextProps.diagram.toothTreatmentMap &&
    previousProps.diagram.treatmentsCatalog ===
      nextProps.diagram.treatmentsCatalog &&
    previousProps.diagram.visits === nextProps.diagram.visits &&
    previousProps.diagram.filteredCatalog === nextProps.diagram.filteredCatalog
  );
}

export const CenterPanel = memo(CenterPanelComponent, areCenterPanelPropsEqual);
