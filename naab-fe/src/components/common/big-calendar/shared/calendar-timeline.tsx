import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentTime } from '@/hooks/common/current-time';
import { cn } from '@/utils/common/cn';
import {
  formatTimeInTimeZone,
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

interface CalendarTimelineProps {
  firstVisibleHour: number;
  lastVisibleHour: number;
  days?: Date[];
  timeZone?: string;
  markerStickyOffsetPx?: number | string;
  lineStickyOffsetPx?: number | string;
}

function offsetCss(value: number | string) {
  return typeof value === 'number' ? `${value}px` : value;
}

export const CalendarTimeline = memo(function CalendarTimeline(
  props: CalendarTimelineProps
) {
  const { i18n } = useTranslation();
  const currentTime = useCurrentTime();
  const parts = getTimePartsInTimeZone(currentTime, props.timeZone);
  const visibleStartMinutes = props.firstVisibleHour * 60;
  const visibleRangeMinutes =
    (props.lastVisibleHour - props.firstVisibleHour) * 60;
  const topPercent =
    ((parts.hour * 60 + parts.minute - visibleStartMinutes) /
      visibleRangeMinutes) *
    100;

  if (topPercent < 0 || topPercent >= 100) {
    return null;
  }

  const todayKey = getDateKeyInTimeZone(currentTime, props.timeZone);
  const days = props.days?.length ? props.days : [currentTime];
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';
  const lineStart =
    props.lineStickyOffsetPx !== undefined
      ? offsetCss(props.lineStickyOffsetPx)
      : 0;

  return (
    <div
      className="pointer-events-none absolute inset-x-0"
      style={{ top: `${topPercent}%` }}
    >
      <div
        className="sticky start-0 z-[16] flex w-0 shrink-0"
        style={
          props.markerStickyOffsetPx !== undefined
            ? { insetInlineStart: offsetCss(props.markerStickyOffsetPx) }
            : undefined
        }
      >
        <div className="absolute start-0 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary rtl:translate-x-1/2" />
        <div className="absolute end-full top-1/2 me-2 -translate-y-1/2 whitespace-nowrap rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-[var(--text-inverted)]">
          {formatTimeInTimeZone(currentTime, props.timeZone, locale)}
        </div>
      </div>
      <div
        className="pointer-events-none absolute top-0 z-[11] grid h-0 min-w-0"
        style={{
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          insetInlineStart: lineStart,
          insetInlineEnd: 0
        }}
      >
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className={cn(
              'h-0',
              getDateKeyInTimeZone(day, props.timeZone) === todayKey
                ? 'border-t-2 border-[color:var(--primary)]'
                : 'border-t border-[color:var(--primary)] opacity-40'
            )}
          />
        ))}
      </div>
    </div>
  );
});
