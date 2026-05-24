import { XCircleIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { TruncateText } from '@/components/common/truncate-text';
import type { AddedTreatmentItem } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import { useToothPopoverTreatmentRow } from '@/hooks/pages/_app/patient-detail/use-tooth-popover-treatment-row';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

interface ToothPopoverTreatmentRowProps {
  treatment: AddedTreatmentItem;
  onRemove: (treatment: AddedTreatmentItem) => void;
  isLocked: boolean;
}

interface ToothPopoverTreatmentIndicatorProps {
  color: string;
  showErrorStyle: boolean;
  interactive: boolean;
}

function ToothPopoverTreatmentIndicator(
  props: ToothPopoverTreatmentIndicatorProps
) {
  if (!props.interactive) {
    return (
      <span
        className="size-5 shrink-0 rounded-full ring-1 ring-black/5"
        style={{ backgroundColor: props.color }}
      />
    );
  }

  return (
    <span className="relative flex size-5 shrink-0 items-center justify-center">
      <motion.span
        initial={false}
        animate={{ opacity: props.showErrorStyle ? 0 : 1 }}
        transition={{ duration: 0.15 }}
        className="absolute top-1/2 start-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/5"
        style={{ backgroundColor: props.color }}
      />
      <motion.span
        initial={false}
        animate={{ opacity: props.showErrorStyle ? 1 : 0 }}
        transition={{ duration: 0.15 }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <XCircleIcon className="size-5 text-error" weight="fill" />
      </motion.span>
    </span>
  );
}

export function ToothPopoverTreatmentRow(props: ToothPopoverTreatmentRowProps) {
  const treatmentRow = useToothPopoverTreatmentRow(props);
  const rowClassName = cn(
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start',
    !props.isLocked &&
      'relative z-10 cursor-pointer transition-colors duration-200',
    !props.isLocked &&
      (treatmentRow.showErrorStyle ? 'text-error' : 'text-text-primary')
  );
  const rowContent = (
    <>
      <ToothPopoverTreatmentIndicator
        color={props.treatment.color}
        showErrorStyle={treatmentRow.showErrorStyle}
        interactive={!props.isLocked}
      />
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
          props.isLocked ? 'text-text-primary' : 'text-inherit'
        )}
      >
        {props.treatment.name}
      </TruncateText>
      <span
        className={cn(
          'shrink-0 text-xs tabular-nums',
          props.isLocked
            ? 'text-text-tertiary'
            : cn(
                'transition-colors duration-200',
                treatmentRow.showErrorStyle
                  ? 'text-error/80'
                  : 'text-text-tertiary'
              )
        )}
      >
        {formatCurrency(props.treatment.price)}
      </span>
    </>
  );

  if (props.isLocked) {
    return <div className={rowClassName}>{rowContent}</div>;
  }

  return (
    <button
      ref={treatmentRow.itemRef}
      type="button"
      onClick={treatmentRow.handleRemove}
      onMouseEnter={treatmentRow.handleMouseEnter}
      onMouseLeave={treatmentRow.handleMouseLeave}
      className={rowClassName}
    >
      {rowContent}
    </button>
  );
}
