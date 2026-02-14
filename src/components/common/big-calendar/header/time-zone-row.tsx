import { cn } from '@/utils/common/cn';
import type { TimeZoneOption } from '@/utils/common/time-zone';

interface TimeZoneRowProps {
  option: TimeZoneOption;
  isSelected: boolean;
  onSelect: (timeZone: string) => void;
  isArabic: boolean;
  onHover: (target: HTMLButtonElement) => void;
}

export function TimeZoneRow(props: TimeZoneRowProps) {
  const rowClassName = props.isArabic
    ? 'relative z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm transition-colors duration-200'
    : 'relative z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm transition-colors duration-200';

  return (
    <button
      type="button"
      className={cn(
        rowClassName,
        'active:bg-secondary-active',
        props.isSelected && 'bg-secondary font-medium'
      )}
      onClick={() => props.onSelect(props.option.value)}
      onMouseEnter={(event) => props.onHover(event.currentTarget)}
    >
      {props.isArabic ? (
        <>
          <span className="shrink-0 text-sm text-text-tertiary tabular-nums">
            {props.option.offsetLabel}
          </span>
          <span className="min-w-0 truncate text-text-primary">
            {props.option.longName}
          </span>
        </>
      ) : (
        <>
          <span className="shrink-0 text-sm text-text-primary tabular-nums">
            {props.option.offsetLabel}
          </span>
          <span className="min-w-0 truncate text-text-primary">
            {props.option.longName}
          </span>
          <span className="min-w-0 truncate text-text-secondary">
            {props.option.city}
          </span>
        </>
      )}
    </button>
  );
}
