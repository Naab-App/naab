import type { ReactNode } from 'react';
import { memo, useCallback, useMemo, useRef } from 'react';
import type { ToothColorPreviewSource } from '@/components/common/teeth-schema/teeth-schema';
import { TeethSchema } from '@/components/common/teeth-schema/teeth-schema';
import { DroppableToothWrapper } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/droppable-tooth-wrapper';
import { MobileToothTreatmentsContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/mobile-tooth-treatments-content';
import { ToothPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-content';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useCenterPanel } from '@/hooks/pages/_app/patient-detail/center-panel';
import type { TreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (toothNumber: number) => boolean;
  showNumbers?: boolean;
}

function CenterPanelComponent(props: CenterPanelProps) {
  const { diagram } = props;
  const centerPanel = useCenterPanel({ diagram });
  const diagramRef = useRef(diagram);
  const {
    closePopover,
    handlePopoverOpenChange,
    isMobile,
    openPopoverTooth,
    teethData,
    toothHasTreatments,
    translate,
    treatmentCatalogMap
  } = centerPanel;

  diagramRef.current = diagram;

  const treatmentDragStore = props.treatmentDragStore;
  const toothPreview = useMemo<ToothColorPreviewSource>(
    () => ({
      subscribe: treatmentDragStore.subscribe,
      getToothPreviewColor: (toothNumber) => {
        const snapshot = treatmentDragStore.getSnapshot();
        if (
          !snapshot.previewColor ||
          !snapshot.previewToothNumbers.has(toothNumber)
        ) {
          return null;
        }

        return snapshot.previewColor;
      }
    }),
    [treatmentDragStore]
  );

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode) => {
      const hasTreatments = toothHasTreatments(toothNumber);
      const canOpenToothSheet = isMobile || hasTreatments;
      const isPopoverOpen = openPopoverTooth === toothNumber;
      const currentDiagram = diagramRef.current;

      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          treatmentDragStore={props.treatmentDragStore}
          getIsTreatmentDropDisabled={props.getIsTreatmentDropDisabled}
        >
          {canOpenToothSheet ? (
            <Popover
              open={isPopoverOpen}
              onOpenChange={(isOpen) =>
                handlePopoverOpenChange(toothNumber, isOpen)
              }
            >
              <PopoverTrigger asChild>
                <div className="relative w-full">{toothElement}</div>
              </PopoverTrigger>
              <PopoverContent
                sideOffset={8}
                className={cn(
                  isMobile
                    ? 'overflow-hidden p-0'
                    : 'z-50 flex w-72 max-h-[min(80vh,32rem,var(--radix-popover-content-available-height))] flex-col overflow-hidden rounded-xl border bg-background-base p-0 shadow-md outline-hidden'
                )}
              >
                {isMobile ? (
                  <MobileToothTreatmentsContent
                    toothNumber={toothNumber}
                    diagram={currentDiagram}
                  />
                ) : (
                  <ToothPopoverContent
                    toothNumber={toothNumber}
                    diagram={currentDiagram}
                    t={translate}
                    onEmpty={closePopover}
                  />
                )}
              </PopoverContent>
            </Popover>
          ) : (
            toothElement
          )}
        </DroppableToothWrapper>
      );
    },
    [
      closePopover,
      props.getIsTreatmentDropDisabled,
      props.treatmentDragStore,
      handlePopoverOpenChange,
      isMobile,
      openPopoverTooth,
      toothHasTreatments,
      translate
    ]
  );

  return (
    <div className="relative flex h-full w-full min-h-0 min-w-0 flex-col items-center justify-center overflow-auto p-4 hide-scrollbar">
      <TeethSchema
        selectedTooth={openPopoverTooth}
        onToothSelect={diagram.selectTooth}
        teethData={teethData}
        treatmentCatalogMap={treatmentCatalogMap}
        dentition={diagram.activeDentition}
        getToothHasHoverEffect={toothHasTreatments}
        toothPreview={toothPreview}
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
      nextProps.diagram.treatmentsCatalog
  );
}

export const CenterPanel = memo(CenterPanelComponent, areCenterPanelPropsEqual);
