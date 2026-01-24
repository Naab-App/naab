import {
  addDays,
  addMonths,
  subDays,
  subMonths,
  isSameDay,
  isSameMonth,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  format,
  parseISO,
  differenceInMinutes,
  isWithinInterval,
  type Locale
} from 'date-fns';

import type {
  CalendarCell,
  CalendarEvent,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours,
  CalendarEventWithPosition
} from '@/@types/common/big-calendar';

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 0, to: 24 },
  1: { from: 0, to: 24 },
  2: { from: 0, to: 24 },
  3: { from: 0, to: 24 },
  4: { from: 0, to: 24 },
  5: { from: 0, to: 24 },
  6: { from: 0, to: 24 }
};

export const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

export const PIXELS_PER_HOUR = 216;
export const MINUTES_PER_SNAP = 15;

export function rangeText(
  view: CalendarView,
  date: Date,
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0,
  locale?: Locale,
  rangeDays: RangeDays = 1
) {
  const formatString = locale?.code === 'ar' ? 'd MMM, yyyy' : 'MMM d, yyyy';
  let start: Date;
  let end: Date;

  switch (view) {
    case 'month':
      start = startOfMonth(date);
      end = endOfMonth(date);
      break;
    case 'range': {
      const rangeStart = getRangeStartDate(date, rangeDays, weekStartsOn);
      if (rangeDays === 1) {
        return format(rangeStart, formatString, { locale });
      }
      const rangeEnd = getRangeEndDate(rangeStart, rangeDays);
      start = rangeStart;
      end = rangeEnd;
      break;
    }
    case 'doctor':
      return format(startOfDay(date), formatString, { locale });
    default:
      return 'Error while formatting';
  }

  return `${format(start, formatString, { locale })} - ${format(end, formatString, { locale })}`;
}

export function navigateDate(
  date: Date,
  view: CalendarView,
  direction: 'previous' | 'next',
  rangeDays: RangeDays = 1
): Date {
  if (view === 'month') {
    const operation = direction === 'next' ? addMonths : subMonths;
    return operation(date, 1);
  }

  if (view === 'doctor') {
    const operation = direction === 'next' ? addDays : subDays;
    return operation(date, 1);
  }

  const operation = direction === 'next' ? addDays : subDays;
  return operation(date, rangeDays);
}

export function getRangeStartDate(
  date: Date,
  _rangeDays: RangeDays,
  _weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0
) {
  return startOfDay(date);
}

export function getRangeEndDate(rangeStart: Date, rangeDays: RangeDays) {
  return endOfDay(addDays(rangeStart, rangeDays - 1));
}

export function groupEvents(dayEvents: CalendarEvent[]) {
  const sortedEvents = dayEvents.sort(
    (a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
  );
  const groups: CalendarEvent[][] = [];

  for (const event of sortedEvents) {
    const eventStart = parseISO(event.startDate);

    let placed = false;
    for (const group of groups) {
      const lastEventInGroup = group[group.length - 1];
      const lastEventEnd = parseISO(lastEventInGroup.endDate);

      if (eventStart >= lastEventEnd) {
        group.push(event);
        placed = true;
        break;
      }
    }

    if (!placed) groups.push([event]);
  }

  return groups;
}

export function getEventBlockStyle(
  event: CalendarEvent,
  day: Date,
  groupIndex: number,
  groupSize: number,
  visibleHoursRange?: { from: number; to: number }
) {
  const startDate = parseISO(event.startDate);
  const endDate = parseISO(event.endDate);
  const dayStart = new Date(day);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(day);
  dayEnd.setHours(23, 59, 59, 999);

  const eventStart = startDate < dayStart ? dayStart : startDate;
  const eventEnd = endDate > dayEnd ? dayEnd : endDate;

  const startMinutes = differenceInMinutes(eventStart, dayStart);
  const durationMinutes = differenceInMinutes(eventEnd, eventStart);

  let top;
  let height;

  if (visibleHoursRange) {
    const visibleStartMinutes = visibleHoursRange.from * 60;
    const visibleEndMinutes = visibleHoursRange.to * 60;
    const visibleRangeMinutes = visibleEndMinutes - visibleStartMinutes;
    top = ((startMinutes - visibleStartMinutes) / visibleRangeMinutes) * 100;
    height = (durationMinutes / visibleRangeMinutes) * 100;
  } else {
    top = (startMinutes / 1440) * 100;
    height = (durationMinutes / 1440) * 100;
  }

  const width = 100 / groupSize;
  const left = groupIndex * width;

  return {
    top: `${top}%`,
    height: `${height}%`,
    width: `${width}%`,
    left: `${left}%`
  };
}

export function isWorkingHour(
  day: Date,
  hour: number,
  workingHours: WorkingHours
) {
  const dayIndex = day.getDay() as keyof typeof workingHours;
  const dayHours = workingHours[dayIndex];
  return hour >= dayHours.from && hour < dayHours.to;
}

export function getVisibleHours(
  visibleHours: VisibleHours,
  events: CalendarEvent[]
) {
  let earliestEventHour = visibleHours.from;
  let latestEventHour = visibleHours.to;

  events.forEach((event) => {
    const startHour = parseISO(event.startDate).getHours();
    const endTime = parseISO(event.endDate);
    const endHour = endTime.getHours() + (endTime.getMinutes() > 0 ? 1 : 0);
    if (startHour < earliestEventHour) earliestEventHour = startHour;
    if (endHour > latestEventHour) latestEventHour = endHour;
  });

  latestEventHour = Math.min(latestEventHour, 24);

  const hours = Array.from(
    { length: latestEventHour - earliestEventHour },
    (_, i) => i + earliestEventHour
  );

  return { hours, earliestEventHour, latestEventHour };
}

export function getCalendarCells(
  selectedDate: Date,
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0
): CalendarCell[] {
  const TOTAL_CELLS = 42;
  const currentYear = selectedDate.getFullYear();
  const currentMonth = selectedDate.getMonth();

  const getDaysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();

  const getFirstDayOfMonth = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return (day - weekStartsOn + 7) % 7;
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfMonth = getFirstDayOfMonth(currentYear, currentMonth);
  const daysInPrevMonth = getDaysInMonth(currentYear, currentMonth - 1);

  const prevMonthCells = Array.from({ length: firstDayOfMonth }, (_, i) => ({
    day: daysInPrevMonth - firstDayOfMonth + i + 1,
    currentMonth: false,
    date: new Date(
      currentYear,
      currentMonth - 1,
      daysInPrevMonth - firstDayOfMonth + i + 1
    )
  }));

  const currentMonthCells = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    currentMonth: true,
    date: new Date(currentYear, currentMonth, i + 1)
  }));

  const remainingCells = TOTAL_CELLS - prevMonthCells.length - currentMonthCells.length;
  const nextMonthCells = Array.from({ length: remainingCells }, (_, i) => ({
    day: i + 1,
    currentMonth: false,
    date: new Date(currentYear, currentMonth + 1, i + 1)
  }));

  return [...prevMonthCells, ...currentMonthCells, ...nextMonthCells];
}

export function getMonthCellEvents(
  date: Date,
  events: CalendarEvent[]
): CalendarEventWithPosition[] {
  return events
    .filter((event) => isSameDay(parseISO(event.startDate), date))
    .sort(
      (a, b) =>
        parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
    )
    .map((event, index) => ({
      ...event,
      position: index
    }));
}

export function filterEventsByView(
  events: CalendarEvent[],
  selectedDate: Date,
  selectedUserId: string | 'all',
  view: CalendarView,
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0,
  rangeDays: RangeDays = 1
) {
  return events.filter((event) => {
    const eventStartDate = parseISO(event.startDate);
    const isUserMatch =
      selectedUserId === 'all' || event.user.id === selectedUserId;

    if (view === 'month') {
      return isSameMonth(eventStartDate, selectedDate) && isUserMatch;
    }

    if (view === 'range') {
      const rangeStart = getRangeStartDate(
        selectedDate,
        rangeDays,
        weekStartsOn
      );
      const rangeEnd = getRangeEndDate(rangeStart, rangeDays);
      return (
        isWithinInterval(eventStartDate, { start: rangeStart, end: rangeEnd }) &&
        isUserMatch
      );
    }

    if (view === 'doctor') {
      return isSameDay(eventStartDate, selectedDate);
    }

    return false;
  });
}
