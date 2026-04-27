import type * as React from 'react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';
import type { TimeZoneOption } from '@/utils/common/time-zone';

interface TimeZoneRowProps extends Omit<
  React.ComponentPropsWithoutRef<'button'>,
  'onSelect' | 'style'
> {
  option: TimeZoneOption;
  isSelected: boolean;
  isHighlighted: boolean;
  isArabic: boolean;
  onSelect: (timeZone: string) => void;
  style: React.CSSProperties;
}

export function TimeZoneRow(props: TimeZoneRowProps) {
  const {
    option,
    isSelected,
    isHighlighted,
    isArabic,
    onSelect,
    style,
    className,
    onClick,
    ...buttonProps
  } = props;
  const isActive = isSelected || isHighlighted;
  const rowClassName = isArabic
    ? 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-2 rounded-sm bg-transparent px-3 py-2 text-start text-sm text-text-secondary outline-hidden transition-[color] duration-200'
    : 'absolute start-0 top-0 z-10 grid w-full grid-cols-[7.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-sm bg-transparent px-3 py-2 text-start text-sm text-text-secondary outline-hidden transition-[color] duration-200';

  return (
    <button
      {...buttonProps}
      type="button"
      style={style}
      className={cn(
        rowClassName,
        isSelected && 'font-medium text-text-primary',
        isHighlighted && 'text-secondary-foreground',
        isSelected && isHighlighted && 'text-secondary-foreground',
        !isHighlighted && 'hover:text-secondary-foreground',
        'active:bg-secondary-active active:text-secondary-foreground',
        className
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          onSelect(option.value);
        }
      }}
    >
      {isArabic ? (
        <>
          <span className="shrink-0 text-sm text-inherit tabular-nums">
            {option.offsetLabel}
          </span>
          <TruncateText className="text-inherit">
            {option.longName}
          </TruncateText>
        </>
      ) : (
        <>
          <span className="shrink-0 text-sm text-inherit tabular-nums">
            {option.offsetLabel}
          </span>
          <TruncateText className="text-inherit">
            {option.longName}
          </TruncateText>
          <TruncateText
            className={cn('text-inherit', !isActive && 'opacity-80')}
          >
            {option.city}
          </TruncateText>
        </>
      )}
    </button>
  );
}
