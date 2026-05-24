import { memo, useCallback, useMemo } from 'react';
import type { CalendarEventWithPosition } from '@/@types/common/big-calendar';
import { addDays, format, startOfWeek } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { DayCell } from '@/components/common/big-calendar/views/month-view/day-cell';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  getCalendarCells,
  getMonthCellEvents
} from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';
import { getDateKeyInTimeZone } from '@/utils/common/time-zone';

const EMPTY_CELL_EVENTS: CalendarEventWithPosition[] = [];

export const CalendarMonthView = memo(function CalendarMonthView() {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date(), {
      weekStartsOn: calendar.weekStartsOn
    });

    return Array.from({ length: 7 }, (_, i) =>
      format(addDays(start, i), 'EEEE', { locale })
    );
  }, [calendar.weekStartsOn, locale]);

  const todayKey = getDateKeyInTimeZone(new Date(), selectedTimeZone);

  const gridCells = useMemo(() => {
    const cells = getCalendarCells(
      calendar.selectedDate,
      calendar.weekStartsOn
    );

    return cells.map((cell, index) => {
      const events = getMonthCellEvents(
        cell.date,
        calendar.filteredEvents,
        selectedTimeZone
      );

      return {
        cell,
        isFirstColumn: index % 7 === 0,
        events: events.length > 0 ? events : EMPTY_CELL_EVENTS
      };
    });
  }, [
    calendar.selectedDate,
    calendar.weekStartsOn,
    calendar.filteredEvents,
    selectedTimeZone
  ]);

  const navigateToDay = useCallback(
    (date: Date) => {
      calendar.setSelectedDate(date);
      if (calendar.dayDrillDownView === 'range') {
        calendar.setRangeDays(1);
      }
      calendar.setView(calendar.dayDrillDownView);
    },
    [
      calendar.dayDrillDownView,
      calendar.setSelectedDate,
      calendar.setRangeDays,
      calendar.setView
    ]
  );

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden',
        calendar.classNames?.monthView
      )}
    >
      <div className="grid grid-cols-7 border-b">
        {weekDays.map((day, index) => (
          <div
            key={index}
            className={cn(
              'flex items-center justify-center border-s py-2',
              index === 0 && 'border-s-0'
            )}
          >
            <span className="text-xs font-medium text-muted-foreground">
              {day}
            </span>
          </div>
        ))}
      </div>
      <ScrollArea className="flex-1 min-h-0" type="always">
        <div className="grid grid-cols-7">
          {gridCells.map((item) => (
            <DayCell
              key={item.cell.date.toISOString()}
              cell={item.cell}
              events={item.events}
              isFirstColumn={item.isFirstColumn}
              todayKey={todayKey}
              onNavigateToDay={navigateToDay}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
});
