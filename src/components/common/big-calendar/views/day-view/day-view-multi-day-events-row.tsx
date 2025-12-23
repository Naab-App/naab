import type { CalendarEvent } from '@/@types/common/big-calendar';
import { endOfDay, isWithinInterval, parseISO, startOfDay } from 'date-fns';

import { MonthEventBadge } from '../../shared/month-event-badge';

interface DayViewMultiDayEventsRowProps {
  selectedDate: Date;
  multiDayEvents: CalendarEvent[];
}

export function DayViewMultiDayEventsRow(props: DayViewMultiDayEventsRowProps) {
  const dayStart = startOfDay(props.selectedDate);
  const dayEnd = endOfDay(props.selectedDate);

  const eventsInDay = props.multiDayEvents.filter((event) => {
    const eventStart = parseISO(event.startDate);
    const eventEnd = parseISO(event.endDate);
    const isOverlapping =
      isWithinInterval(dayStart, { start: eventStart, end: eventEnd }) ||
      isWithinInterval(dayEnd, { start: eventStart, end: eventEnd }) ||
      (eventStart <= dayStart && eventEnd >= dayEnd);
    return isOverlapping;
  });

  if (eventsInDay.length === 0) return null;

  return (
    <div className="flex border-b">
      <div className="w-18" />
      <div className="flex flex-1 flex-col gap-1 border-s py-1">
        {eventsInDay.map((event) => (
          <MonthEventBadge key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
