import { useState } from 'react';
import { XCircleIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { isSlabOverItem } from '@/components/ui/floating-list-slab';
import {
  useToothPopoverHighlight,
  useToothPopoverItemHighlight
} from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import type { AddedTreatmentItem } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import {
  formatTreatmentPlacementLabel,
  formatTreatmentPlacementRemovalLabel,
  isSharedTreatmentPlacement
} from '@/utils/common/treatment-placement-label';

interface ToothPopoverTreatmentRowProps {
  treatment: AddedTreatmentItem;
  onRemove: (treatment: AddedTreatmentItem) => void;
  isLocked: boolean;
}

export function ToothPopoverTreatmentRow(props: ToothPopoverTreatmentRowProps) {
  const { t } = useTranslation();
  const [isHovered, setIsHovered] = useState(false);
  const toothPopoverHighlight = useToothPopoverHighlight();
  const toothPopoverItemHighlight = useToothPopoverItemHighlight(
    props.treatment.toothTreatmentId
  );
  const isUnderSlab = isSlabOverItem(
    toothPopoverHighlight?.slab,
    props.treatment.toothTreatmentId
  );
  const showErrorStyle = isHovered || isUnderSlab;
  const anchorToothNumber = props.treatment.toothNumbers[0] ?? 0;
  const placementLabel = formatTreatmentPlacementLabel(t, {
    scope: props.treatment.scope,
    toothNumber: anchorToothNumber,
    toothNumbers: props.treatment.toothNumbers
  });
  const showScopeLabel = isSharedTreatmentPlacement({
    scope: props.treatment.scope,
    toothNumbers: props.treatment.toothNumbers,
    toothNumber: anchorToothNumber
  });
  const removalLabel = formatTreatmentPlacementRemovalLabel(t, {
    scope: props.treatment.scope,
    toothNumber: anchorToothNumber,
    toothNumbers: props.treatment.toothNumbers
  });

  if (props.isLocked) {
    return (
      <div className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start">
        <span
          className="size-5 shrink-0 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.color }}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <TruncateText className="text-sm font-medium text-text-primary">
            {props.treatment.name}
          </TruncateText>
          {showScopeLabel && placementLabel ? (
            <TruncateText className="text-[10px] font-medium uppercase tracking-wide text-text-tertiary">
              {placementLabel}
            </TruncateText>
          ) : null}
        </div>
        <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
          {formatCurrency(props.treatment.price)}
        </span>
      </div>
    );
  }

  const handleMouseEnter = () => {
    setIsHovered(true);
    toothPopoverItemHighlight.onMouseEnter();
  };

  return (
    <button
      ref={toothPopoverItemHighlight.itemRef}
      type="button"
      title={removalLabel}
      onClick={() => props.onRemove(props.treatment)}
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
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-4 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.color }}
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
      <TruncateText className="flex-1 text-sm font-medium text-inherit">
        {props.treatment.name}
      </TruncateText>
      {showScopeLabel && placementLabel ? (
        <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-text-tertiary">
          {placementLabel}
        </span>
      ) : null}
      <span
        className={cn(
          'shrink-0 text-xs tabular-nums transition-colors duration-200',
          showErrorStyle ? 'text-error/80' : 'text-text-tertiary'
        )}
      >
        {formatCurrency(props.treatment.price)}
      </span>
    </button>
  );
}
