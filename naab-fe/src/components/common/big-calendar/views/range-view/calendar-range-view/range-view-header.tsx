import { format } from 'date-fns';
import type { Locale } from 'date-fns';
import type { CSSProperties } from 'react';
import { TimeZoneSelector } from '@/components/common/big-calendar/header/time-zone-selector';
import { cn } from '@/utils/common/cn';

interface RangeViewHeaderProps {
  rangeDates: Date[];
  rangeDateKeys: string[];
  todayKey: string;
  gridStyle: CSSProperties;
  locale: Locale;
  timeZone: string;
  onTimeZoneChange: (tz: string) => void;
}

export function RangeViewHeader(props: RangeViewHeaderProps) {
  const dateFormat = { locale: props.locale };

  return (
    <div className="relative z-20 flex border-b border-border/80 bg-background">
      <div className="min-w-[60px] w-12 md:w-18 shrink-0">
        <TimeZoneSelector
          value={props.timeZone}
          onChange={props.onTimeZoneChange}
        />
      </div>
      <div className="grid flex-1 divide-x border-s" style={props.gridStyle}>
        {props.rangeDateKeys.map((dayKey, dayIndex) => (
          <div
            key={dayKey}
            className="relative py-2 text-center text-xs font-medium text-muted-foreground"
          >
            {format(props.rangeDates[dayIndex], 'EE', dateFormat)}{' '}
            <span
              className={cn(
                'ms-1 font-semibold text-foreground',
                dayKey === props.todayKey &&
                  'rounded bg-(--primary) px-1.5 text-text-inverted'
              )}
            >
              {format(props.rangeDates[dayIndex], 'd', dateFormat)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
