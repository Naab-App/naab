import { useCallback, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { ToothTreatmentResponse, VisitResponse } from '@/api/visits/types';
import { XCircleIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { AnimatePresence, motion } from 'motion/react';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { formatCurrency } from '@/utils/common/currency';

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface VisitTreatmentRowProps {
  treatment: ToothTreatmentResponse;
  isLocked: boolean;
  onRemove: (toothTreatmentId: string) => void;
  containerRef: RefObject<HTMLDivElement | null>;
  onHighlight: (rect: HighlightRect) => void;
}

function VisitTreatmentRow(props: VisitTreatmentRowProps) {
  const [isHovered, setIsHovered] = useState(false);
  const itemRef = useRef<HTMLButtonElement>(null);

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
    if (!itemRef.current || !props.containerRef.current) {
      return;
    }

    const itemRect = itemRef.current.getBoundingClientRect();
    const containerRect = props.containerRef.current.getBoundingClientRect();

    props.onHighlight({
      top:
        itemRect.top - containerRect.top + props.containerRef.current.scrollTop,
      left:
        itemRect.left -
        containerRect.left +
        props.containerRef.current.scrollLeft,
      width: itemRect.width,
      height: itemRect.height
    });
  }, [props]);

  if (props.isLocked) {
    return (
      <div className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start">
        <span
          className="size-5 shrink-0 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.treatmentColor }}
        />
        <span className="flex-1 truncate text-sm font-medium text-text-primary">
          <span className="text-text-tertiary">
            #{props.treatment.toothNumber}
          </span>{' '}
          {props.treatment.treatmentName}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
          {formatCurrency(props.treatment.effectivePrice)}
        </span>
      </div>
    );
  }

  return (
    <button
      ref={itemRef}
      type="button"
      onClick={() => props.onRemove(props.treatment.id)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
      className="relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start"
    >
      <span className="relative flex size-5 shrink-0 items-center justify-center">
        <motion.span
          initial={false}
          animate={{ opacity: isHovered ? 0 : 1 }}
          transition={{ duration: 0.15 }}
          className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.treatmentColor }}
        />
        <motion.span
          initial={false}
          animate={{ opacity: isHovered ? 1 : 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <XCircleIcon className="size-5 text-error" weight="fill" />
        </motion.span>
      </span>
      <span className="flex-1 truncate text-sm font-medium text-text-primary">
        <span className="text-text-tertiary">
          #{props.treatment.toothNumber}
        </span>{' '}
        {props.treatment.treatmentName}
      </span>
      <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
        {formatCurrency(props.treatment.effectivePrice)}
      </span>
    </button>
  );
}

interface VisitTreatmentsPopoverContentProps {
  visit: VisitResponse;
  isLocked: boolean;
  onRemoveToothTreatment: (visitId: string, toothTreatmentId: string) => void;
  t: TFunction;
}

export function VisitTreatmentsPopoverContent(
  props: VisitTreatmentsPopoverContentProps
) {
  const breakpoint = useBreakpoint();
  const containerRef = useRef<HTMLDivElement>(null);
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );

  const groupedByTooth = useMemo(() => {
    const groups = new Map<number, ToothTreatmentResponse[]>();

    for (const toothTreatment of props.visit.toothTreatments) {
      const existingTreatments = groups.get(toothTreatment.toothNumber);
      if (existingTreatments) {
        existingTreatments.push(toothTreatment);
      } else {
        groups.set(toothTreatment.toothNumber, [toothTreatment]);
      }
    }

    return Array.from(groups.entries()).sort(([left], [right]) => left - right);
  }, [props.visit.toothTreatments]);

  if (props.visit.toothTreatments.length === 0) {
    return (
      <p className="py-3 text-center text-sm text-text-tertiary">
        {props.t('teethDiagram.noTreatmentsInVisit')}
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => setHighlightRect(null)}
      className="relative max-h-60 overflow-auto overscroll-contain hide-scrollbar"
    >
      <AnimatePresence>
        {highlightRect && !props.isLocked && breakpoint.isAbove('2xl') && (
          <motion.div
            key="visit-highlight"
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
            style={{ top: 0, left: 0 }}
          />
        )}
      </AnimatePresence>
      {groupedByTooth.map(([toothNumber, treatments], groupIndex) => (
        <div key={toothNumber}>
          {groupIndex > 0 && (
            <div className="mx-2.5 my-1 border-t border-border-default" />
          )}
          {treatments.map((toothTreatment) => (
            <VisitTreatmentRow
              key={toothTreatment.id}
              treatment={toothTreatment}
              isLocked={props.isLocked}
              onRemove={(toothTreatmentId) =>
                props.onRemoveToothTreatment(props.visit.id, toothTreatmentId)
              }
              containerRef={containerRef}
              onHighlight={setHighlightRect}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
