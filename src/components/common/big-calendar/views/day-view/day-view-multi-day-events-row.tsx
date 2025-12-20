import {
  differenceInDays,
  endOfDay,
  isWithinInterval,
  parseISO,
  startOfDay
} from 'date-fns';

import type { CalendarEvent } from '@/@types/common/big-calendar';

import { MonthEventBadge } from '../../shared/month-event-badge';

interface DayViewMultiDayEventsRowProps {
  selectedDate: Date;
  multiDayEvents: CalendarEvent[];
}

export function DayViewMultiDayEventsRow(props: DayViewMultiDayEventsRowProps) {
  const dayStart = startOfDay(props.selectedDate);
  const dayEnd = endOfDay(props.selectedDate);

  const multiDayEventsInDay = props.multiDayEvents
    .filter((event) => {
      const eventStart = parseISO(event.startDate);
      const eventEnd = parseISO(event.endDate);
      const isOverlapping =
        isWithinInterval(dayStart, { start: eventStart, end: eventEnd }) ||
        isWithinInterval(dayEnd, { start: eventStart, end: eventEnd }) ||
        (eventStart <= dayStart && eventEnd >= dayEnd);
      return isOverlapping;
    })
    .sort((a, b) => {
      const durationA = differenceInDays(
        parseISO(a.endDate),
        parseISO(a.startDate)
      );
      const durationB = differenceInDays(
        parseISO(b.endDate),
        parseISO(b.startDate)
      );
      return durationB - durationA;
    });

  if (multiDayEventsInDay.length === 0) return null;

  return (
    <div className="flex border-b">
      <div className="w-18" />
      <div className="flex flex-1 flex-col gap-1 border-s py-1">
        {multiDayEventsInDay.map((event) => {
          const eventStart = startOfDay(parseISO(event.startDate));
          const eventEnd = startOfDay(parseISO(event.endDate));
          const currentDate = startOfDay(props.selectedDate);
          const eventTotalDays = differenceInDays(eventEnd, eventStart) + 1;
          const eventCurrentDay = differenceInDays(currentDate, eventStart) + 1;
          return (
            <MonthEventBadge
              key={event.id}
              event={event}
              cellDate={props.selectedDate}
              eventCurrentDay={eventCurrentDay}
              eventTotalDays={eventTotalDays}
            />
          );
        })}
      </div>
    </div>
  );
}

