import type { ReactNode } from 'react';
import { memo, useCallback, useRef } from 'react';
import {
  TeethSchema,
  type ToothConfig
} from '@/components/common/teeth-schema/teeth-schema';
import { DroppableToothWrapper } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/droppable-tooth-wrapper';
import { MobileToothTreatmentsContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/mobile-tooth-treatments-content';
import { ToothPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-content';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useCenterPanel } from '@/hooks/pages/_app/patient-detail/center-panel';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
  isDragActive: boolean;
  isToothDropDisabled?: (toothNumber: number) => boolean;
}

function CenterPanelComponent(props: CenterPanelProps) {
  const { diagram, isDragActive, isToothDropDisabled } = props;
  const centerPanel = useCenterPanel({ diagram });
  const diagramRef = useRef(diagram);
  const isToothDropDisabledRef = useRef(isToothDropDisabled);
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
  isToothDropDisabledRef.current = isToothDropDisabled;

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode, config: ToothConfig) => {
      const hasTreatments = toothHasTreatments(toothNumber);
      const canOpenToothSheet = isMobile || hasTreatments;
      const isPopoverOpen = openPopoverTooth === toothNumber;
      const currentDiagram = diagramRef.current;

      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          config={config}
          isDragActive={isDragActive}
          isDropDisabled={
            isToothDropDisabledRef.current?.(toothNumber) ?? false
          }
        >
          {isDragActive ? (
            toothElement
          ) : canOpenToothSheet ? (
            <Popover
              open={isPopoverOpen}
              onOpenChange={(isOpen) =>
                handlePopoverOpenChange(toothNumber, isOpen)
              }
            >
              <PopoverTrigger asChild>
                <div className="relative h-fit w-fit">{toothElement}</div>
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
      handlePopoverOpenChange,
      isDragActive,
      isMobile,
      openPopoverTooth,
      toothHasTreatments,
      translate
    ]
  );

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-auto p-4 hide-scrollbar">
      <TeethSchema
        selectedTooth={openPopoverTooth}
        onToothSelect={diagram.selectTooth}
        teethData={teethData}
        treatmentCatalogMap={treatmentCatalogMap}
        getToothHasHoverEffect={toothHasTreatments}
        renderToothWrapper={renderToothWrapper}
      />
    </div>
  );
}

function areCenterPanelPropsEqual(
  previousProps: CenterPanelProps,
  nextProps: CenterPanelProps
): boolean {
  return (
    previousProps.isDragActive === nextProps.isDragActive &&
    previousProps.isToothDropDisabled === nextProps.isToothDropDisabled &&
    previousProps.diagram.selectedToothNumber ===
      nextProps.diagram.selectedToothNumber &&
    previousProps.diagram.selectTooth === nextProps.diagram.selectTooth &&
    previousProps.diagram.toothTreatmentMap ===
      nextProps.diagram.toothTreatmentMap &&
    previousProps.diagram.treatmentsCatalog ===
      nextProps.diagram.treatmentsCatalog
  );
}

export const CenterPanel = memo(CenterPanelComponent, areCenterPanelPropsEqual);
