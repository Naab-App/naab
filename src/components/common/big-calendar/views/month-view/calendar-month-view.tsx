import { useMemo } from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { addDays, format, startOfWeek } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../../calendar-context';
import { DayCell } from './day-cell';
import { cn } from '@/utils/common';
import {
  calculateMonthEventPositions,
  getCalendarCells
} from '@/utils/common/big-calendar';

interface CalendarMonthViewProps {
  singleDayEvents: CalendarEvent[];
  multiDayEvents: CalendarEvent[];
}

export function CalendarMonthView(props: CalendarMonthViewProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const allEvents = [...props.multiDayEvents, ...props.singleDayEvents];

  const cells = useMemo(
    () => getCalendarCells(calendar.selectedDate, calendar.weekStartsOn),
    [calendar.selectedDate, calendar.weekStartsOn]
  );

  const eventPositions = useMemo(
    () =>
      calculateMonthEventPositions(
        props.multiDayEvents,
        props.singleDayEvents,
        calendar.selectedDate
      ),
    [props.multiDayEvents, props.singleDayEvents, calendar.selectedDate]
  );

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date(), {
      weekStartsOn: calendar.weekStartsOn
    });
    return Array.from({ length: 7 }).map((_, i) =>
      format(addDays(start, i), 'EEEE', { locale })
    );
  }, [calendar.weekStartsOn, locale]);

  return (
    <div className={cn('flex h-full flex-col', calendar.classNames?.monthView)}>
      <div className="grid grid-cols-7 divide-x">
        {weekDays.map((day) => (
          <div key={day} className="flex items-center justify-center py-2">
            <span className="text-xs font-medium text-muted-foreground">
              {day}
            </span>
          </div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 grid-rows-6 overflow-hidden">
        {cells.map((cell) => (
          <DayCell
            key={cell.date.toISOString()}
            cell={cell}
            events={allEvents}
            eventPositions={eventPositions}
          />
        ))}
      </div>
    </div>
  );
}
