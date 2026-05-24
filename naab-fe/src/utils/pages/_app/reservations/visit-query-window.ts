import type { CalendarView } from '@/@types/common/big-calendar';
import { addDays, addMonths, startOfDay, startOfMonth } from 'date-fns';

export type ReservationsCalendarView = Exclude<CalendarView, 'range'>;

export function getVisitQueryWindow(
  selectedDate: Date,
  view: ReservationsCalendarView
): { start: Date; end: Date } {
  if (view === 'month') {
    const monthStart = startOfMonth(selectedDate);

    return {
      start: addDays(monthStart, -1),
      end: addDays(addMonths(monthStart, 1), 1)
    };
  }

  const dayStart = startOfDay(selectedDate);

  return {
    start: addDays(dayStart, -1),
    end: addDays(dayStart, 2)
  };
}
