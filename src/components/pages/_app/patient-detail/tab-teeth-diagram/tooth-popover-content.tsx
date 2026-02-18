import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ToothPopoverTreatmentRow } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-treatment-row';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useToothPopoverContent } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ToothPopoverHighlightContextValue {
  highlightRect: HighlightRect | null;
  setHighlightRect: (rect: HighlightRect | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const ToothPopoverHighlightContext = createContext<ToothPopoverHighlightContextValue | null>(null);

export function useToothPopoverHighlight() {
  return useContext(ToothPopoverHighlightContext);
}

export function useToothPopoverItemHighlight() {
  const highlightContext = useToothPopoverHighlight();
  const itemRef = useRef<HTMLButtonElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!highlightContext || !itemRef.current) return;

    const container = highlightContext.containerRef.current;
    if (!container) return;

    const itemRect = itemRef.current.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    highlightContext.setHighlightRect({
      top: itemRect.top - containerRect.top + container.scrollTop,
      left: itemRect.left - containerRect.left + container.scrollLeft,
      width: itemRect.width,
      height: itemRect.height
    });
  }, [highlightContext]);

  return { itemRef, onMouseEnter };
}

interface ToothPopoverContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
  t: (key: string) => string;
  onEmpty?: () => void;
}

export function ToothPopoverContent(props: ToothPopoverContentProps) {
  const { addedTreatments, handleRemoveTreatment, hasAddedTreatments } =
    useToothPopoverContent({
      toothNumber: props.toothNumber,
      diagram: props.diagram
    });

  const isLocked = props.diagram.isSelectedVisitLocked;
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

  useEffect(() => {
    if (!hasAddedTreatments) {
      props.onEmpty?.();
    }
  }, [hasAddedTreatments, props.onEmpty]);

  if (!hasAddedTreatments) {
    return null;
  }

  return (
    <ToothPopoverHighlightContext.Provider value={contextValue}>
      <div className="flex max-h-[min(400px,calc(100vh-300px))] w-full flex-col overflow-hidden">
        <div
          ref={containerRef}
          onWheel={(e) => e.stopPropagation()}
          onMouseLeave={() => setHighlightRect(null)}
          className="relative flex-1 min-h-0 overflow-auto overscroll-contain py-2 px-1"
        >
          <AnimatePresence>
            {highlightRect && !isLocked && (
              <motion.div
                key="popover-highlight"
                className="pointer-events-none absolute z-0 rounded-lg bg-error/10"
                initial={false}
                animate={{
                  x: highlightRect.left,
                  y: highlightRect.top,
                  width: highlightRect.width,
                  height: highlightRect.height,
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
          {addedTreatments.map((treatment) => (
            <ToothPopoverTreatmentRow
              key={treatment.toothTreatmentId}
              treatment={treatment}
              onRemove={handleRemoveTreatment}
              isLocked={isLocked}
            />
          ))}
        </div>
      </div>
    </ToothPopoverHighlightContext.Provider>
  );
}
