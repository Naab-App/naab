import type { CalendarView } from '@/@types/common/big-calendar';
import { getReservationsInitialVisitListParams } from '@naab/shared/warmup-reservations';
import { addDays, addMonths, startOfDay, startOfMonth } from 'date-fns';

export type ReservationsCalendarView = Exclude<CalendarView, 'range'>;

export { getReservationsInitialVisitListParams };

export function getVisitQueryWindow(
  selectedDate: Date,
  view: ReservationsCalendarView
): { start: Date; end: Date } {
  const dayStart = startOfDay(selectedDate);

  if (view === 'month') {
    const monthStart = startOfMonth(selectedDate);

    return {
      start: addDays(monthStart, -1),
      end: addDays(addMonths(monthStart, 1), 1)
    };
  }

  return {
    start: addDays(dayStart, -1),
    end: addDays(dayStart, 2)
  };
}
