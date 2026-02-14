import { useMemo } from 'react';
import { addDays, format, startOfWeek } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { TimeZoneSelector } from '@/components/common/big-calendar/header/time-zone-selector';
import { DayCell } from '@/components/common/big-calendar/views/month-view/day-cell';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getCalendarCells } from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';

export function CalendarMonthView() {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const cells = useMemo(
    () => getCalendarCells(calendar.selectedDate, calendar.weekStartsOn),
    [calendar.selectedDate, calendar.weekStartsOn]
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
    <div
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden',
        calendar.classNames?.monthView
      )}
    >
      <div className="border-b">
        <TimeZoneSelector
          value={calendar.timeZone}
          onChange={calendar.setTimeZone}
        />
      </div>
      <div className="grid grid-cols-7 border-b">
        {weekDays.map((day, index) => (
          <div
            key={day}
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
          {cells.map((cell, index) => (
            <DayCell
              key={cell.date.toISOString()}
              cell={cell}
              events={calendar.filteredEvents}
              isFirstColumn={index % 7 === 0}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
