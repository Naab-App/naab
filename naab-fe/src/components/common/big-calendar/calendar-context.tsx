import { createContext, useContext } from 'react';
import type { CalendarContextValue } from '@/@types/common/components/big-calendar/calendar-context';

export type { CalendarContextValue };

export const CalendarContext = createContext<CalendarContextValue | null>(null);

export function useCalendarContext(): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (!context) {
    throw new Error('useCalendarContext must be used within BigCalendar');
  }
  return context;
}
