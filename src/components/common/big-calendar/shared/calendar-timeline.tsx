import { format, isToday } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCurrentTime } from '@/hooks/common/use-current-time';
import { cn } from '@/utils/common';

interface CalendarTimelineProps {
  firstVisibleHour: number;
  lastVisibleHour: number;
  days?: Date[];
}

export function CalendarTimeline(props: CalendarTimelineProps) {
  const { i18n } = useTranslation();
  const currentTime = useCurrentTime();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const getCurrentTimePosition = () => {
    const minutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const visibleStartMinutes = props.firstVisibleHour * 60;
    const visibleEndMinutes = props.lastVisibleHour * 60;
    const visibleRangeMinutes = visibleEndMinutes - visibleStartMinutes;
    return ((minutes - visibleStartMinutes) / visibleRangeMinutes) * 100;
  };

  const formatCurrentTime = () => format(currentTime, 'h:mm a', { locale });

  const days = props.days?.length ? props.days : [currentTime];

  const currentHour = currentTime.getHours();
  if (
    currentHour < props.firstVisibleHour ||
    currentHour >= props.lastVisibleHour
  )
    return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-[5]"
      style={{ top: `${getCurrentTimePosition()}%` }}
    >
      <div className="absolute start-0 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--error)] rtl:translate-x-1/2" />
      <div className="absolute start-0 flex w-fit -translate-y-1/2 translate-x-[calc(-100%-0.5rem)] justify-end rounded bg-[var(--error)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-inverted)] rtl:translate-x-[calc(100%+0.5rem)]">
        {formatCurrentTime()}
      </div>
      <div
        className="grid w-full"
        style={{
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`
        }}
      >
        {days.map((day) => {
          const isTodayCell = isToday(day);
          return (
            <div
              key={day.toISOString()}
              className={cn(
                'h-0',
                isTodayCell
                  ? 'border-t-2 border-[color:var(--error)]'
                  : 'border-t border-[color:var(--error)] opacity-40'
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
