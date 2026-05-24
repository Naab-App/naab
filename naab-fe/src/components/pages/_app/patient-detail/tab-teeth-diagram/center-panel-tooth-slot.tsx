import type { ReactNode } from 'react';
import { DroppableToothWrapper } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/droppable-tooth-wrapper';
import { MobileToothTreatmentsContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/mobile-tooth-treatments-content';
import { ToothPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-content';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { TreatmentDragStore } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface CenterPanelToothSlotProps {
  toothNumber: number;
  toothElement: ReactNode;
  diagram: TeethDiagramHook;
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (
    toothNumber: number,
    treatmentId: string
  ) => boolean;
  canOpenToothSheet: boolean;
  isPopoverOpen: boolean;
  isMobile: boolean;
  translate: (key: string) => string;
  onPopoverOpenChange: (isOpen: boolean) => void;
  onClosePopover: () => void;
}

export function CenterPanelToothSlot(props: CenterPanelToothSlotProps) {
  if (!props.canOpenToothSheet) {
    return (
      <DroppableToothWrapper
        toothNumber={props.toothNumber}
        treatmentDragStore={props.treatmentDragStore}
        getIsTreatmentDropDisabled={props.getIsTreatmentDropDisabled}
      >
        {props.toothElement}
      </DroppableToothWrapper>
    );
  }

  return (
    <DroppableToothWrapper
      toothNumber={props.toothNumber}
      treatmentDragStore={props.treatmentDragStore}
      getIsTreatmentDropDisabled={props.getIsTreatmentDropDisabled}
    >
      <Popover
        open={props.isPopoverOpen}
        onOpenChange={props.onPopoverOpenChange}
      >
        <PopoverTrigger asChild>
          <div className="relative w-full">{props.toothElement}</div>
        </PopoverTrigger>
        <PopoverContent
          sideOffset={8}
          className={cn(
            props.isMobile
              ? 'overflow-hidden p-0'
              : 'z-50 flex w-72 max-h-[min(80vh,32rem,var(--radix-popover-content-available-height))] flex-col overflow-hidden rounded-xl border bg-background-base p-0 shadow-md outline-hidden'
          )}
        >
          {props.isMobile ? (
            <MobileToothTreatmentsContent
              toothNumber={props.toothNumber}
              diagram={props.diagram}
            />
          ) : (
            <ToothPopoverContent
              toothNumber={props.toothNumber}
              diagram={props.diagram}
              t={props.translate}
              onEmpty={props.onClosePopover}
            />
          )}
        </PopoverContent>
      </Popover>
    </DroppableToothWrapper>
  );
}
