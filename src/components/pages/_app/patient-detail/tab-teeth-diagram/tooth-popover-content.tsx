import { AnimatePresence, motion } from 'motion/react';
import { ToothPopoverTreatmentRow } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-treatment-row';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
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
  const { isAbove } = useBreakpoint();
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
      <div className="flex max-h-[min(400px,calc(100vh-300px))] w-full flex-col overflow-hidden">
        <div
          ref={toothPopoverContent.containerRef}
          onWheel={(e) => e.stopPropagation()}
          onMouseLeave={toothPopoverContent.clearHighlight}
          className="relative flex-1 min-h-0 overflow-auto overscroll-contain hide-scrollbar py-1.5 px-1.5"
        >
          <AnimatePresence>
            {toothPopoverContent.highlightRect &&
              !toothPopoverContent.isLocked &&
              isAbove('2xl') && (
                <motion.div
                  key="popover-highlight"
                  className="pointer-events-none absolute z-0 rounded-lg bg-error/10"
                  initial={false}
                  animate={{
                    x: toothPopoverContent.highlightRect.left,
                    y: toothPopoverContent.highlightRect.top,
                    width: toothPopoverContent.highlightRect.width,
                    height: toothPopoverContent.highlightRect.height,
                    opacity: 1
                  }}
                  exit={{ opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 25,
                    mass: 1,
                    opacity: { duration: 0.15 }
                  }}
                  style={{
                    top: 0,
                    left: 0
                  }}
                />
              )}
          </AnimatePresence>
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
