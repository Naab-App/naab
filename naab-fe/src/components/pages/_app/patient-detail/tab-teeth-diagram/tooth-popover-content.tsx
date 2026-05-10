import { ToothPopoverTreatmentRow } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-treatment-row';
import { FloatingListSlabLayer } from '@/components/ui/floating-list-slab';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import {
  ToothPopoverHighlightContext,
  useToothPopoverContent
} from '@/hooks/pages/_app/patient-detail/tooth-popover-content';

interface ToothPopoverContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
  t: (key: string) => string;
  onEmpty?: () => void;
}

export function ToothPopoverContent(props: ToothPopoverContentProps) {
  const touchScreen = useTouchScreen();
  const toothPopoverContent = useToothPopoverContent({
    toothNumber: props.toothNumber,
    diagram: props.diagram,
    onEmpty: props.onEmpty
  });

  if (!toothPopoverContent.hasAddedTreatments) {
    return null;
  }

  return (
    <ToothPopoverHighlightContext.Provider
      value={toothPopoverContent.highlightContextValue}
    >
      <div className="flex min-h-0 w-full max-h-[min(400px,calc(100vh-300px))] flex-1 flex-col overflow-hidden">
        <div
          ref={toothPopoverContent.containerRef}
          onWheel={(e) => e.stopPropagation()}
          onMouseLeave={toothPopoverContent.clearHighlight}
          className="relative flex-1 min-h-0 overflow-auto overscroll-contain hide-scrollbar py-1.5 px-1.5"
        >
          <FloatingListSlabLayer
            motionKey="popover-highlight"
            roundedClassName="rounded-lg"
            show={
              !toothPopoverContent.isLocked && !touchScreen.hasTouchCapability
            }
            slab={toothPopoverContent.slab}
          />
          {toothPopoverContent.addedTreatments.map((treatment) => (
            <ToothPopoverTreatmentRow
              key={treatment.toothTreatmentId}
              treatment={treatment}
              onRemove={toothPopoverContent.handleRemoveTreatment}
              isLocked={toothPopoverContent.isLocked}
            />
          ))}
        </div>
      </div>
    </ToothPopoverHighlightContext.Provider>
  );
}
