import {
  CheckCircleIcon,
  MinusCircleIcon,
  PlusCircleIcon
} from '@phosphor-icons/react';
import { type TreatmentItem } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

interface ToothPopoverTreatmentRowProps {
  treatment: TreatmentItem;
  style: React.CSSProperties;
  onToggle: (treatment: TreatmentItem) => void;
  isLocked: boolean;
}

export function ToothPopoverTreatmentRow(props: ToothPopoverTreatmentRowProps) {
  const { isLocked } = props;

  if (isLocked) {
    return (
      <div
        style={props.style}
        className={cn(
          'absolute start-0 top-0 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start',
          props.treatment.isAdded ? 'bg-primary/5' : ''
        )}
      >
        {props.treatment.isAdded && (
          <CheckCircleIcon
            className="size-5 shrink-0 text-primary"
            weight="fill"
          />
        )}
        <span
          className="size-2.5 shrink-0 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.color }}
        />
        <span
          className={cn(
            'flex-1 truncate text-sm',
            props.treatment.isAdded
              ? 'font-medium text-text-primary'
              : 'text-text-secondary'
          )}
        >
          {props.treatment.name}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
          {formatCurrency(props.treatment.price)}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => props.onToggle(props.treatment)}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start group transition-colors duration-100',
        props.treatment.isAdded
          ? 'bg-primary/5 hover:bg-error/5'
          : 'hover:bg-primary/5'
      )}
    >
      {props.treatment.isAdded ? (
        <>
          <CheckCircleIcon
            className="size-5 shrink-0 text-primary group-hover:hidden"
            weight="fill"
          />
          <MinusCircleIcon
            className="hidden size-5 shrink-0 text-error group-hover:block"
            weight="fill"
          />
        </>
      ) : (
        <PlusCircleIcon
          className="size-5 shrink-0 text-text-tertiary transition-colors duration-100 group-hover:text-primary"
          weight="regular"
        />
      )}
      <span
        className="size-2.5 shrink-0 rounded-full ring-1 ring-black/5"
        style={{ backgroundColor: props.treatment.color }}
      />
      <span
        className={cn(
          'flex-1 truncate text-sm transition-colors duration-100',
          props.treatment.isAdded
            ? 'font-medium text-text-primary'
            : 'text-text-secondary group-hover:text-text-primary'
        )}
      >
        {props.treatment.name}
      </span>
      <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
        {formatCurrency(props.treatment.price)}
      </span>
    </button>
  );
}
