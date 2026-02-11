import {
  addDays,
  addMinutes,
  addMonths,
  differenceInMinutes,
  endOfDay,
  endOfMonth,
  format,
  type Locale,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMinutes,
  subMonths
} from 'date-fns';

import type {
  CalendarCell,
  CalendarEvent,
  CalendarEventWithPosition,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import {
  getDateKeyInTimeZone,
  getDatePartsInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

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

function getDateKeyFromLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateSnappedMoveMinutes(
  deltaY: number,
  originalStartDate: Date
): number {
  const rawDeltaMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
  const originalMinutesFromMidnight =
    originalStartDate.getHours() * 60 + originalStartDate.getMinutes();
  const newMinutesFromMidnight = originalMinutesFromMidnight + rawDeltaMinutes;
  const snappedMinutesFromMidnight =
    Math.round(newMinutesFromMidnight / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
  return snappedMinutesFromMidnight - originalMinutesFromMidnight;
}

export function calculateSnappedResizeMinutes(
  deltaY: number,
  originalEndDate: Date,
  originalStartDate: Date
): number {
  const rawDeltaMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
  const originalEndMinutesFromMidnight =
    originalEndDate.getHours() * 60 + originalEndDate.getMinutes();
  const newEndMinutesFromMidnight =
    originalEndMinutesFromMidnight + rawDeltaMinutes;
  const snappedEndMinutesFromMidnight =
    Math.round(newEndMinutesFromMidnight / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

  let delta = snappedEndMinutesFromMidnight - originalEndMinutesFromMidnight;

  const originalStartMinutes =
    originalStartDate.getHours() * 60 + originalStartDate.getMinutes();
  const currentDuration = originalEndMinutesFromMidnight - originalStartMinutes;
  const minDelta = MINUTES_PER_SNAP - currentDuration;
  delta = Math.max(minDelta, delta);

  return delta;
}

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

export interface OverlapPosition {
  column: number;
  totalColumns: number;
}

export function calculateOverlapPositions(
  events: CalendarEvent[]
): Map<CalendarEvent['id'], OverlapPosition> {
  if (events.length === 0) return new Map();

  const sortedEvents = [...events].sort(
    (a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
  );

  const eventColumns = new Map<CalendarEvent['id'], number>();

  const columnEndTimes: Date[] = [];

  for (const event of sortedEvents) {
    const eventStart = parseISO(event.startDate);
    const eventEnd = parseISO(event.endDate);

    let assignedColumn = -1;
    for (let col = 0; col < columnEndTimes.length; col++) {
      if (columnEndTimes[col] <= eventStart) {
        assignedColumn = col;
        break;
      }
    }

    if (assignedColumn === -1) {
      assignedColumn = columnEndTimes.length;
      columnEndTimes.push(eventEnd);
    } else {
      columnEndTimes[assignedColumn] = eventEnd;
    }

    eventColumns.set(event.id, assignedColumn);
  }

  const result = new Map<CalendarEvent['id'], OverlapPosition>();

  for (const event of sortedEvents) {
    const eventStart = parseISO(event.startDate);
    const eventEnd = parseISO(event.endDate);

    const overlappingEvents = sortedEvents.filter((other) => {
      if (other.id === event.id) return true;
      const otherStart = parseISO(other.startDate);
      const otherEnd = parseISO(other.endDate);

      return eventStart < otherEnd && eventEnd > otherStart;
    });

    let maxColumn = 0;
    for (const overlapping of overlappingEvents) {
      const col = eventColumns.get(overlapping.id) ?? 0;
      maxColumn = Math.max(maxColumn, col);
    }

    result.set(event.id, {
      column: eventColumns.get(event.id) ?? 0,
      totalColumns: maxColumn + 1
    });
  }

  return result;
}

export function getOverlappingEventStyle(
  event: CalendarEvent,
  firstHour: number,
  position: OverlapPosition,
  timeZone?: string
): {
  top: string;
  height: string;
  left: string;
  width: string;
} {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);
  const duration = differenceInMinutes(end, start);

  const { hour: startHour, minute: startMinute } = timeZone
    ? getTimePartsInTimeZone(start, timeZone)
    : { hour: start.getHours(), minute: start.getMinutes() };
  const startMinutes = startHour * 60 + startMinute;
  const firstHourMinutes = firstHour * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / 60) * PIXELS_PER_HOUR;
  const height = (duration / 60) * PIXELS_PER_HOUR;

  const width = 100 / position.totalColumns;
  const left = position.column * width;

  return {
    top: `${top}px`,
    height: `${height}px`,
    left: `${left}%`,
    width: `${width}%`
  };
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

  let top: number;
  let height: number;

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
  workingHours: WorkingHours,
  timeZone?: string
) {
  const dayIndex = (
    timeZone ? getWeekdayIndexInTimeZone(day, timeZone) : day.getDay()
  ) as keyof typeof workingHours;
  const dayHours = workingHours[dayIndex];
  return hour >= dayHours.from && hour < dayHours.to;
}

export function getVisibleHours(
  visibleHours: VisibleHours,
  events: CalendarEvent[],
  timeZone?: string
) {
  let earliestEventHour = visibleHours.from;
  let latestEventHour = visibleHours.to;

  events.forEach((event) => {
    const startDate = parseISO(event.startDate);
    const endTime = parseISO(event.endDate);

    const { hour: startHour } = timeZone
      ? getTimePartsInTimeZone(startDate, timeZone)
      : { hour: startDate.getHours() };
    const { hour: endHourBase, minute: endMinute } = timeZone
      ? getTimePartsInTimeZone(endTime, timeZone)
      : { hour: endTime.getHours(), minute: endTime.getMinutes() };

    const endHour = endHourBase + (endMinute > 0 ? 1 : 0);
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

  const remainingCells =
    TOTAL_CELLS - prevMonthCells.length - currentMonthCells.length;
  const nextMonthCells = Array.from({ length: remainingCells }, (_, i) => ({
    day: i + 1,
    currentMonth: false,
    date: new Date(currentYear, currentMonth + 1, i + 1)
  }));

  return [...prevMonthCells, ...currentMonthCells, ...nextMonthCells];
}

export function getMonthCellEvents(
  date: Date,
  events: CalendarEvent[],
  timeZone?: string
): CalendarEventWithPosition[] {
  const dayKey = getDateKeyFromLocalDate(date);
  return events
    .filter((event) => {
      const eventStartDate = parseISO(event.startDate);
      return getDateKeyInTimeZone(eventStartDate, timeZone) === dayKey;
    })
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
  rangeDays: RangeDays = 1,
  timeZone?: string
) {
  const selectedDateKey = getDateKeyFromLocalDate(selectedDate);
  const selectedDateMonth = selectedDate.getMonth() + 1;
  const selectedDateYear = selectedDate.getFullYear();

  let rangeDateKeys: Set<string> | null = null;
  if (view === 'range') {
    const rangeStart = getRangeStartDate(selectedDate, rangeDays, weekStartsOn);
    rangeDateKeys = new Set(
      Array.from({ length: rangeDays }, (_, i) =>
        getDateKeyFromLocalDate(addDays(rangeStart, i))
      )
    );
  }

  return events.filter((event) => {
    const eventStartDate = parseISO(event.startDate);
    const isUserMatch =
      selectedUserId === 'all' || event.user.id === selectedUserId;

    if (view === 'month') {
      const eventParts = getDatePartsInTimeZone(eventStartDate, timeZone);
      return (
        eventParts.year === selectedDateYear &&
        eventParts.month === selectedDateMonth &&
        isUserMatch
      );
    }

    if (view === 'range') {
      const eventDayKey = getDateKeyInTimeZone(eventStartDate, timeZone);
      return Boolean(rangeDateKeys?.has(eventDayKey) && isUserMatch);
    }

    if (view === 'doctor') {
      const eventDayKey = getDateKeyInTimeZone(eventStartDate, timeZone);
      return eventDayKey === selectedDateKey;
    }

    return false;
  });
}

export function doTimesOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 < end2 && end1 > start2;
}

export function getConflictingEvents(
  events: CalendarEvent[],
  proposedStart: Date,
  proposedEnd: Date,
  dentistId: string | undefined,
  patientId: string | undefined,
  excludeEventId: CalendarEvent['id']
): CalendarEvent[] {
  return events.filter((event) => {
    if (event.id === excludeEventId) return false;

    const eventStart = parseISO(event.startDate);
    const eventEnd = parseISO(event.endDate);

    const hasTimeOverlap = doTimesOverlap(
      proposedStart,
      proposedEnd,
      eventStart,
      eventEnd
    );

    if (!hasTimeOverlap) return false;

    const sameDentist = dentistId && event.dentistId === dentistId;
    const samePatient = patientId && event.patientId === patientId;

    return sameDentist || samePatient;
  });
}

export function findNearestAvailableSlot(
  events: CalendarEvent[],
  proposedStart: Date,
  duration: number,
  dentistId: string | undefined,
  patientId: string | undefined,
  excludeEventId: CalendarEvent['id'],
  direction: 'both' | 'forward' | 'backward' = 'both'
): Date | null {
  const proposedEnd = addMinutes(proposedStart, duration);
  const conflicts = getConflictingEvents(
    events,
    proposedStart,
    proposedEnd,
    dentistId,
    patientId,
    excludeEventId
  );

  if (conflicts.length === 0) {
    return proposedStart;
  }

  const relevantEvents = events.filter((event) => {
    if (event.id === excludeEventId) return false;
    const sameDentist = dentistId && event.dentistId === dentistId;
    const samePatient = patientId && event.patientId === patientId;
    return sameDentist || samePatient;
  });

  const dayStart = startOfDay(proposedStart);
  const dayEnd = endOfDay(proposedStart);

  let forwardSlot: Date | null = null;
  let backwardSlot: Date | null = null;

  if (direction === 'both' || direction === 'forward') {
    const sortedAfter = relevantEvents
      .map((e) => parseISO(e.endDate))
      .filter((endTime) => endTime >= proposedStart && endTime <= dayEnd)
      .sort((a, b) => a.getTime() - b.getTime());

    for (const candidateStart of sortedAfter) {
      const snappedStart = new Date(candidateStart);
      snappedStart.setMinutes(
        Math.ceil(snappedStart.getMinutes() / MINUTES_PER_SNAP) *
          MINUTES_PER_SNAP
      );
      const candidateEnd = addMinutes(snappedStart, duration);

      if (candidateEnd > dayEnd) continue;

      const candidateConflicts = getConflictingEvents(
        events,
        snappedStart,
        candidateEnd,
        dentistId,
        patientId,
        excludeEventId
      );

      if (candidateConflicts.length === 0) {
        forwardSlot = snappedStart;
        break;
      }
    }
  }

  if (direction === 'both' || direction === 'backward') {
    const sortedBefore = relevantEvents
      .map((e) => parseISO(e.startDate))
      .filter(
        (startTime) => startTime <= proposedStart && startTime >= dayStart
      )
      .sort((a, b) => b.getTime() - a.getTime());

    for (const conflictStart of sortedBefore) {
      const candidateEnd = new Date(conflictStart);
      candidateEnd.setMinutes(
        Math.floor(candidateEnd.getMinutes() / MINUTES_PER_SNAP) *
          MINUTES_PER_SNAP
      );
      const candidateStart = subMinutes(candidateEnd, duration);

      if (candidateStart < dayStart) continue;

      const candidateConflicts = getConflictingEvents(
        events,
        candidateStart,
        candidateEnd,
        dentistId,
        patientId,
        excludeEventId
      );

      if (candidateConflicts.length === 0) {
        backwardSlot = candidateStart;
        break;
      }
    }
  }

  if (forwardSlot && backwardSlot) {
    const forwardDistance = Math.abs(
      forwardSlot.getTime() - proposedStart.getTime()
    );
    const backwardDistance = Math.abs(
      proposedStart.getTime() - backwardSlot.getTime()
    );
    return forwardDistance <= backwardDistance ? forwardSlot : backwardSlot;
  }

  return forwardSlot || backwardSlot;
}

const NEW_EVENT_PLACEHOLDER_ID = '__new__';

export function resolveCreationSlot(
  events: CalendarEvent[],
  proposedStart: Date,
  durationMinutes: number,
  dentistId: string | undefined,
  patientId?: string
): { startDate: Date; endDate: Date } {
  const proposedEnd = addMinutes(proposedStart, durationMinutes);
  const conflicts = getConflictingEvents(
    events,
    proposedStart,
    proposedEnd,
    dentistId,
    patientId,
    NEW_EVENT_PLACEHOLDER_ID
  );

  if (conflicts.length === 0) {
    return { startDate: proposedStart, endDate: proposedEnd };
  }

  const adjustedStart = findNearestAvailableSlot(
    events,
    proposedStart,
    durationMinutes,
    dentistId,
    patientId,
    NEW_EVENT_PLACEHOLDER_ID,
    'both'
  );

  if (!adjustedStart) {
    return { startDate: proposedStart, endDate: proposedEnd };
  }

  return {
    startDate: adjustedStart,
    endDate: addMinutes(adjustedStart, durationMinutes)
  };
}

export function getMaxResizeEndTime(
  events: CalendarEvent[],
  eventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined,
  currentEndTime: Date
): Date {
  const dayEnd = endOfDay(currentEndTime);
  let maxEndTime = dayEnd;

  const relevantEvents = events.filter((event) => {
    if (event.id === eventId) return false;
    const sameDentist = dentistId && event.dentistId === dentistId;
    const samePatient = patientId && event.patientId === patientId;
    return sameDentist || samePatient;
  });

  for (const event of relevantEvents) {
    const eventStart = parseISO(event.startDate);
    if (eventStart > currentEndTime && eventStart < maxEndTime) {
      maxEndTime = eventStart;
    }
  }

  return maxEndTime;
}
