import { useCallback, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type {
  ToothTreatmentResponse,
  VisitResponse
} from '@/lib/convex/data/visits';
import { XCircleIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { motion } from 'motion/react';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  getFloatingSlabLayout,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

function toothTreatmentRecencyMs(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

interface VisitTreatmentRowProps {
  treatment: ToothTreatmentResponse;
  isLocked: boolean;
  onRemove: (toothTreatmentId: string) => void;
  containerRef: RefObject<HTMLDivElement | null>;
  slab: FloatingSlabState | null;
  onHighlight: (slab: FloatingSlabState) => void;
}

function VisitTreatmentRow(props: VisitTreatmentRowProps) {
  const [isHovered, setIsHovered] = useState(false);
  const itemRef = useRef<HTMLButtonElement>(null);
  const isUnderSlab = isSlabOverItem(props.slab, props.treatment.id);
  const showErrorStyle = isHovered || isUnderSlab;

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
    if (!itemRef.current || !props.containerRef.current) {
      return;
    }

    props.onHighlight({
      layout: getFloatingSlabLayout(
        itemRef.current,
        props.containerRef.current
      ),
      itemKey: props.treatment.id,
      variant: 'error'
    });
  }, [props.containerRef, props.onHighlight, props.treatment.id]);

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
      className={cn(
        'relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start transition-colors duration-200',
        showErrorStyle ? 'text-error' : 'text-text-primary'
      )}
    >
      <span className="relative flex size-5 shrink-0 items-center justify-center">
        <motion.span
          initial={false}
          animate={{ opacity: showErrorStyle ? 0 : 1 }}
          transition={{ duration: 0.15 }}
          className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.treatmentColor }}
        />
        <motion.span
          initial={false}
          animate={{ opacity: showErrorStyle ? 1 : 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <XCircleIcon className="size-5 text-error" weight="fill" />
        </motion.span>
      </span>
      <span className="flex-1 truncate text-sm font-medium text-inherit">
        <span
          className={cn(
            'transition-colors duration-200',
            showErrorStyle ? 'text-error/80' : 'text-text-tertiary'
          )}
        >
          #{props.treatment.toothNumber}
        </span>{' '}
        {props.treatment.treatmentName}
      </span>
      <span
        className={cn(
          'shrink-0 text-xs tabular-nums transition-colors duration-200',
          showErrorStyle ? 'text-error/80' : 'text-text-tertiary'
        )}
      >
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
  const touchScreen = useTouchScreen();
  const containerRef = useRef<HTMLDivElement>(null);
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);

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

    return Array.from(groups.entries())
      .sort(([left], [right]) => left - right)
      .map(([toothNumber, treatments]) => {
        const sorted = [...treatments].sort((a, b) => {
          const createdDiff =
            toothTreatmentRecencyMs(b.createdAt) -
            toothTreatmentRecencyMs(a.createdAt);
          if (createdDiff !== 0) return createdDiff;

          return (
            toothTreatmentRecencyMs(b.updatedAt) -
            toothTreatmentRecencyMs(a.updatedAt)
          );
        });

        return [toothNumber, sorted] as const;
      });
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
      onMouseLeave={() => setSlab(null)}
      className="relative max-h-60 overflow-auto overscroll-contain hide-scrollbar"
    >
      <FloatingListSlabLayer
        motionKey="visit-highlight"
        roundedClassName="rounded-lg"
        show={!props.isLocked && !touchScreen.hasTouchCapability}
        slab={slab}
      />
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
              slab={slab}
              onHighlight={setSlab}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
