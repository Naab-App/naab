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
  const isActive = props.isSelected || props.isHighlighted;
  const rowClassName = props.isArabic
    ? 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-text-secondary transition-colors duration-150'
    : 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-text-secondary transition-colors duration-150';

  return (
    <button
      type="button"
      style={props.style}
      className={cn(
        rowClassName,
        props.isSelected &&
          'bg-secondary font-medium text-secondary-foreground',
        props.isHighlighted &&
          !props.isSelected &&
          'bg-secondary text-secondary-foreground',
        !props.isSelected &&
          !props.isHighlighted &&
          'hover:bg-secondary hover:text-secondary-foreground',
        'active:bg-secondary-active'
      )}
      onClick={() => props.onSelect(props.option.value)}
    >
      {props.isArabic ? (
        <>
          <span className="shrink-0 text-sm text-inherit tabular-nums">
            {props.option.offsetLabel}
          </span>
          <TruncateText className="text-inherit">
            {props.option.longName}
          </TruncateText>
        </>
      ) : (
        <>
          <span className="shrink-0 text-sm text-inherit tabular-nums">
            {props.option.offsetLabel}
          </span>
          <TruncateText className="text-inherit">
            {props.option.longName}
          </TruncateText>
          <TruncateText
            className={cn('text-inherit', !isActive && 'opacity-80')}
          >
            {props.option.city}
          </TruncateText>
        </>
      )}
    </button>
  );
}
