import { useEffect, useState } from 'react';

import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

interface CalendarTimelineProps {
  firstVisibleHour: number;
  lastVisibleHour: number;
}

export function CalendarTimeline(props: CalendarTimelineProps) {
  const { i18n } = useTranslation();
  const [currentTime, setCurrentTime] = useState(new Date());

  const locale = i18n.language === 'ar' ? ar : enUS;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const getCurrentTimePosition = () => {
    const minutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const visibleStartMinutes = props.firstVisibleHour * 60;
    const visibleEndMinutes = props.lastVisibleHour * 60;
    const visibleRangeMinutes = visibleEndMinutes - visibleStartMinutes;
    return ((minutes - visibleStartMinutes) / visibleRangeMinutes) * 100;
  };

  const formatCurrentTime = () => {
    return format(currentTime, 'h:mm a', { locale });
  };

  const currentHour = currentTime.getHours();
  if (
    currentHour < props.firstVisibleHour ||
    currentHour >= props.lastVisibleHour
  )
    return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-50 border-t border-primary"
      style={{ top: `${getCurrentTimePosition()}%` }}
    >
      <div className="absolute start-0 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary rtl:translate-x-1/2" />
      <div className="absolute -start-18 flex w-16 -translate-y-1/2 justify-end bg-background pe-1 text-xs font-medium text-primary">
        {formatCurrentTime()}
      </div>
    </div>
  );
}
