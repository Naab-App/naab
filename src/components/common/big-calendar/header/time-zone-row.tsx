import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';
import type { TimeZoneOption } from '@/utils/common/time-zone';

interface TimeZoneRowProps {
  option: TimeZoneOption;
  isSelected: boolean;
  isHighlighted: boolean;
  isArabic: boolean;
  onSelect: (timeZone: string) => void;
  style: React.CSSProperties;
}

export function TimeZoneRow(props: TimeZoneRowProps) {
  const rowClassName = props.isArabic
    ? 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm transition-colors duration-150'
    : 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm transition-colors duration-150';

  return (
    <button
      type="button"
      style={props.style}
      className={cn(
        rowClassName,
        props.isSelected && 'bg-secondary font-medium',
        props.isHighlighted && !props.isSelected && 'bg-secondary',
        !props.isSelected && !props.isHighlighted && 'hover:bg-secondary',
        'active:bg-secondary-active'
      )}
      onClick={() => props.onSelect(props.option.value)}
    >
      {props.isArabic ? (
        <>
          <span className="shrink-0 text-sm text-text-tertiary tabular-nums">
            {props.option.offsetLabel}
          </span>
          <TruncateText className="text-text-primary">
            {props.option.longName}
          </TruncateText>
        </>
      ) : (
        <>
          <span className="shrink-0 text-sm text-text-primary tabular-nums">
            {props.option.offsetLabel}
          </span>
          <TruncateText className="text-text-primary">
            {props.option.longName}
          </TruncateText>
          <TruncateText className="text-text-secondary">
            {props.option.city}
          </TruncateText>
        </>
      )}
    </button>
  );
}
