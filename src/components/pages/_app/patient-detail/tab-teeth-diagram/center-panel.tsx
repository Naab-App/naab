import type { ReactNode } from 'react';
import { useCallback } from 'react';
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

export function CenterPanel(props: CenterPanelProps) {
  const { diagram, isDragActive, isToothDropDisabled } = props;
  const centerPanel = useCenterPanel({ diagram });

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode, config: ToothConfig) => {
      const hasTreatments = centerPanel.toothHasTreatments(toothNumber);
      const canOpenToothSheet = centerPanel.isMobile || hasTreatments;
      const isPopoverOpen = centerPanel.openPopoverTooth === toothNumber;

      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          config={config}
          isDragActive={isDragActive}
          isDropDisabled={isToothDropDisabled?.(toothNumber) ?? false}
        >
          {isDragActive ? (
            toothElement
          ) : canOpenToothSheet ? (
            <Popover
              open={isPopoverOpen}
              onOpenChange={(isOpen) =>
                centerPanel.handlePopoverOpenChange(toothNumber, isOpen)
              }
            >
              <PopoverTrigger asChild>
                <div className="relative h-fit w-fit">{toothElement}</div>
              </PopoverTrigger>
              <PopoverContent
                sideOffset={8}
                className={cn(
                  centerPanel.isMobile
                    ? 'overflow-hidden p-0'
                    : 'z-50 w-72 max-h-[min(80vh,32rem)] overflow-hidden rounded-xl border bg-background-base p-0 shadow-md outline-hidden'
                )}
              >
                {centerPanel.isMobile ? (
                  <MobileToothTreatmentsContent
                    toothNumber={toothNumber}
                    diagram={diagram}
                  />
                ) : (
                  <ToothPopoverContent
                    toothNumber={toothNumber}
                    diagram={diagram}
                    t={centerPanel.translate}
                    onEmpty={centerPanel.closePopover}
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
    [diagram, isDragActive, isToothDropDisabled, centerPanel]
  );

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-auto p-4 hide-scrollbar">
      <TeethSchema
        selectedTooth={centerPanel.openPopoverTooth}
        onToothSelect={diagram.selectTooth}
        teethData={centerPanel.teethData}
        treatmentCatalogMap={centerPanel.treatmentCatalogMap}
        getToothHasHoverEffect={centerPanel.toothHasTreatments}
        renderToothWrapper={renderToothWrapper}
      />
    </div>
  );
}
