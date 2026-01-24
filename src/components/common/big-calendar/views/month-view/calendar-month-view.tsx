import { useMemo } from 'react';

import { addDays, format, startOfWeek } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../../calendar-context';
import { DayCell } from './day-cell';
import { cn } from '@/utils/common';
import { getCalendarCells } from '@/utils/common/big-calendar';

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
        'flex h-full min-h-0 flex-col overflow-y-auto',
        calendar.classNames?.monthView
      )}
    >
      <div className="grid grid-cols-7 divide-x">
        {weekDays.map((day) => (
          <div key={day} className="flex items-center justify-center py-2">
            <span className="text-xs font-medium text-muted-foreground">
              {day}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((cell) => (
          <DayCell
            key={cell.date.toISOString()}
            cell={cell}
            events={calendar.filteredEvents}
          />
        ))}
      </div>
    </div>
  );
}
