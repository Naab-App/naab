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
  type Locale,
  addDays,
  addMinutes,
  addMonths,
  differenceInMinutes,
  endOfDay,
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMinutes,
  subMonths
} from 'date-fns';
import {
  createDateInTimeZone,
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

export const DEFAULT_PIXELS_PER_HOUR = 200;
export const PIXELS_PER_HOUR = DEFAULT_PIXELS_PER_HOUR;
export const MINUTES_PER_SNAP = 5;
export const SLOTS_PER_HOUR = 60 / MINUTES_PER_SNAP;

export function getPixelsPerHour(zoom: number): number {
  return DEFAULT_PIXELS_PER_HOUR * zoom;
}
export const TIME_SLOT_MINUTES = Array.from(
  { length: SLOTS_PER_HOUR },
  (_, i) => i * MINUTES_PER_SNAP
);
export const CLICK_SLOT_MINUTES = [0, 15, 30, 45];
export const CLICK_SLOTS_PER_HOUR = 4;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const TOTAL_MONTH_CELLS = 42;

type NavigationDirection = 'previous' | 'next';
type SlotSearchDirection = 'both' | 'forward' | 'backward';

interface EventDateRange {
  start: Date;
  end: Date;
}

type CalendarEventTimeLike = Pick<CalendarEvent, 'startDate' | 'endDate'>;
type CalendarEventTimeLikeWithId = CalendarEventTimeLike &
  Pick<CalendarEvent, 'id'>;

function getDateKeyFromLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6
): number {
  const day = new Date(year, month, 1).getDay();

  return (day - weekStartsOn + 7) % 7;
}

function getMinutesFromDate(date: Date): number {
  return date.getHours() * MINUTES_PER_HOUR + date.getMinutes();
}

function parseEventDateRange(event: CalendarEventTimeLike): EventDateRange {
  return {
    start: parseISO(event.startDate),
    end: parseISO(event.endDate)
  };
}

function compareEventStartAscending(
  a: CalendarEventTimeLike,
  b: CalendarEventTimeLike
): number {
  return parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime();
}

function isMatchingResource(
  event: CalendarEvent,
  dentistId: string | undefined,
  patientId: string | undefined
): boolean {
  const sameDentist = Boolean(dentistId && event.dentistId === dentistId);
  const samePatient = Boolean(patientId && event.patientId === patientId);

  return sameDentist || samePatient;
}

function getRelevantEvents(
  events: CalendarEvent[],
  excludedEventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined
): CalendarEvent[] {
  return events.filter((event) => {
    if (event.id === excludedEventId) {
      return false;
    }

    return isMatchingResource(event, dentistId, patientId);
  });
}

function snapMinutes(value: number, mode: 'round' | 'ceil' | 'floor'): number {
  if (mode === 'ceil') {
    return Math.ceil(value / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
  }

  if (mode === 'floor') {
    return Math.floor(value / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
  }

  return Math.round(value / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
}

function snapDateMinutes(date: Date, mode: 'ceil' | 'floor'): Date {
  const next = new Date(date);
  next.setMinutes(snapMinutes(next.getMinutes(), mode));

  return next;
}

export function calculateSnappedMoveMinutes(
  deltaY: number,
  originalStartDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  const rawDeltaMinutes = (deltaY / pixelsPerHour) * MINUTES_PER_HOUR;
  const originalMinutesFromMidnight = getMinutesFromDate(originalStartDate);
  const newMinutesFromMidnight = originalMinutesFromMidnight + rawDeltaMinutes;
  const snappedMinutesFromMidnight = snapMinutes(
    newMinutesFromMidnight,
    'round'
  );

  return snappedMinutesFromMidnight - originalMinutesFromMidnight;
}

export function calculateSnappedResizeMinutes(
  deltaY: number,
  originalEndDate: Date,
  originalStartDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  const rawDeltaMinutes = (deltaY / pixelsPerHour) * MINUTES_PER_HOUR;
  const originalEndMinutesFromMidnight = getMinutesFromDate(originalEndDate);
  const newEndMinutesFromMidnight =
    originalEndMinutesFromMidnight + rawDeltaMinutes;
  const snappedEndMinutesFromMidnight = snapMinutes(
    newEndMinutesFromMidnight,
    'round'
  );

  let delta = snappedEndMinutesFromMidnight - originalEndMinutesFromMidnight;

  const currentDuration = differenceInMinutes(
    originalEndDate,
    originalStartDate
  );
  const minDelta = MINUTES_PER_SNAP - currentDuration;
  delta = Math.max(minDelta, delta);

  return delta;
}

export function calculateSnappedResizeTopMinutes(
  deltaY: number,
  originalStartDate: Date,
  originalEndDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  const rawDeltaMinutes = (deltaY / pixelsPerHour) * MINUTES_PER_HOUR;
  const originalStartMinutesFromMidnight =
    getMinutesFromDate(originalStartDate);
  const newStartMinutesFromMidnight =
    originalStartMinutesFromMidnight + rawDeltaMinutes;
  const snappedStartMinutesFromMidnight = snapMinutes(
    newStartMinutesFromMidnight,
    'round'
  );

  let delta =
    snappedStartMinutesFromMidnight - originalStartMinutesFromMidnight;

  const currentDuration = differenceInMinutes(
    originalEndDate,
    originalStartDate
  );
  const maxDelta = currentDuration - MINUTES_PER_SNAP;
  delta = Math.min(maxDelta, delta);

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
  direction: NavigationDirection,
  rangeDays: RangeDays = 1
): Date {
  const dayOperation = direction === 'next' ? addDays : subDays;
  if (view === 'month') {
    const monthOperation = direction === 'next' ? addMonths : subMonths;

    return monthOperation(date, 1);
  }

  if (view === 'doctor') {
    return dayOperation(date, 1);
  }

  return dayOperation(date, rangeDays);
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
  const sortedEvents = dayEvents.sort(compareEventStartAscending);
  const groups: CalendarEvent[][] = [];

  for (const event of sortedEvents) {
    const { start: eventStart } = parseEventDateRange(event);

    let placed = false;
    for (const group of groups) {
      const lastEventInGroup = group[group.length - 1];
      const { end: lastEventEnd } = parseEventDateRange(lastEventInGroup);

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

export interface ForcedOverlapLane {
  eventId: CalendarEvent['id'];
  laneIndex: number;
}

export interface OverlapCluster {
  eventIds: CalendarEvent['id'][];
  totalColumns: number;
}

export interface CalculateOverlapLayoutOptions {
  orderOverrides?: ReadonlyMap<CalendarEvent['id'], number>;
  forcedLane?: ForcedOverlapLane | null;
}

export interface OverlapLayoutResult {
  positions: Map<CalendarEvent['id'], OverlapPosition>;
  clustersByEventId: Map<CalendarEvent['id'], OverlapCluster>;
}

interface OverlapLayoutEntry {
  event: CalendarEventTimeLikeWithId;
  index: number;
  start: Date;
  end: Date;
}

function doEntriesOverlap(a: OverlapLayoutEntry, b: OverlapLayoutEntry) {
  return doTimesOverlap(a.start, a.end, b.start, b.end);
}

function compareEntriesByLayoutPriority(
  a: OverlapLayoutEntry,
  b: OverlapLayoutEntry,
  orderOverrides?: ReadonlyMap<CalendarEvent['id'], number>
) {
  const aOverride = orderOverrides?.get(a.event.id);
  const bOverride = orderOverrides?.get(b.event.id);

  if (aOverride !== undefined && bOverride !== undefined) {
    if (aOverride !== bOverride) {
      return aOverride - bOverride;
    }
  } else if (aOverride !== undefined || bOverride !== undefined) {
    return aOverride !== undefined ? -1 : 1;
  }

  return a.index - b.index;
}

export function calculateOverlapLayout(
  events: CalendarEventTimeLikeWithId[],
  options: CalculateOverlapLayoutOptions = {}
): OverlapLayoutResult {
  if (events.length === 0) {
    return {
      positions: new Map(),
      clustersByEventId: new Map()
    };
  }

  const entries = events.map((event, index) => {
    const { start, end } = parseEventDateRange(event);

    return {
      event,
      index,
      start,
      end
    };
  });
  const entryById = new Map(
    entries.map((entry) => [entry.event.id, entry] as const)
  );
  const forcedEntry =
    options.forcedLane !== null && options.forcedLane !== undefined
      ? (entryById.get(options.forcedLane.eventId) ?? null)
      : null;
  const orderedEntries = entries
    .filter((entry) => entry.event.id !== forcedEntry?.event.id)
    .sort((a, b) =>
      compareEntriesByLayoutPriority(a, b, options.orderOverrides)
    );

  const positions = new Map<CalendarEvent['id'], OverlapPosition>();
  const laneEntries: OverlapLayoutEntry[][] = [];

  const assignEntryToLane = (
    entry: OverlapLayoutEntry,
    preferredLaneIndex?: number
  ) => {
    if (preferredLaneIndex !== undefined) {
      while (laneEntries.length <= preferredLaneIndex) {
        laneEntries.push([]);
      }
      laneEntries[preferredLaneIndex].push(entry);
      positions.set(entry.event.id, {
        column: preferredLaneIndex,
        totalColumns: 1
      });

      return;
    }

    let laneIndex = 0;
    while (true) {
      const lane = laneEntries[laneIndex];
      const conflicts =
        lane?.some((assignedEntry) => doEntriesOverlap(assignedEntry, entry)) ??
        false;
      if (!conflicts) {
        if (!lane) {
          laneEntries[laneIndex] = [entry];
        } else {
          lane.push(entry);
        }
        positions.set(entry.event.id, {
          column: laneIndex,
          totalColumns: 1
        });

        return;
      }

      laneIndex += 1;
    }
  };

  if (forcedEntry && options.forcedLane) {
    assignEntryToLane(
      forcedEntry,
      Math.max(0, Math.floor(options.forcedLane.laneIndex))
    );
  }

  orderedEntries.forEach((entry) => assignEntryToLane(entry));

  const clustersByEventId = new Map<CalendarEvent['id'], OverlapCluster>();
  const visited = new Set<CalendarEvent['id']>();

  for (const entry of entries) {
    if (visited.has(entry.event.id)) {
      continue;
    }

    const stack = [entry];
    const clusterEntries: OverlapLayoutEntry[] = [];
    visited.add(entry.event.id);

    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) {
        continue;
      }
      clusterEntries.push(current);

      for (const candidate of entries) {
        if (visited.has(candidate.event.id)) {
          continue;
        }
        if (!doEntriesOverlap(current, candidate)) {
          continue;
        }
        visited.add(candidate.event.id);
        stack.push(candidate);
      }
    }

    const totalColumns =
      clusterEntries.reduce((max, clusterEntry) => {
        return Math.max(max, positions.get(clusterEntry.event.id)?.column ?? 0);
      }, 0) + 1;
    const cluster: OverlapCluster = {
      eventIds: clusterEntries.map((clusterEntry) => clusterEntry.event.id),
      totalColumns
    };

    clusterEntries.forEach((clusterEntry) => {
      const currentPosition = positions.get(clusterEntry.event.id);
      if (currentPosition) {
        currentPosition.totalColumns = totalColumns;
      }
      clustersByEventId.set(clusterEntry.event.id, cluster);
    });
  }

  return {
    positions,
    clustersByEventId
  };
}

export function calculateOverlapPositions(
  events: CalendarEventTimeLikeWithId[],
  options: CalculateOverlapLayoutOptions = {}
): Map<CalendarEvent['id'], OverlapPosition> {
  return calculateOverlapLayout(events, options).positions;
}

export function sortOverlapClusterEventIds(
  eventIds: CalendarEvent['id'][],
  positions: ReadonlyMap<CalendarEvent['id'], OverlapPosition>,
  sourceIndices: ReadonlyMap<CalendarEvent['id'], number>,
  orderOverrides?: ReadonlyMap<CalendarEvent['id'], number>
) {
  return [...eventIds].sort((a, b) => {
    const positionA = positions.get(a)?.column ?? 0;
    const positionB = positions.get(b)?.column ?? 0;

    if (positionA !== positionB) {
      return positionA - positionB;
    }

    const overrideA = orderOverrides?.get(a);
    const overrideB = orderOverrides?.get(b);
    if (overrideA !== undefined && overrideB !== undefined) {
      if (overrideA !== overrideB) {
        return overrideA - overrideB;
      }
    } else if (overrideA !== undefined || overrideB !== undefined) {
      return overrideA !== undefined ? -1 : 1;
    }

    return (sourceIndices.get(a) ?? 0) - (sourceIndices.get(b) ?? 0);
  });
}

export function getOverlappingEventStyle(
  event: CalendarEventTimeLike,
  firstHour: number,
  position: OverlapPosition,
  timeZone?: string,
  pixelsPerHour = PIXELS_PER_HOUR
): {
  top: string;
  height: string;
  left: string;
  width: string;
} {
  const { start, end } = parseEventDateRange(event);
  const duration = differenceInMinutes(end, start);

  const { hour: startHour, minute: startMinute } = timeZone
    ? getTimePartsInTimeZone(start, timeZone)
    : { hour: start.getHours(), minute: start.getMinutes() };
  const startMinutes = startHour * MINUTES_PER_HOUR + startMinute;
  const firstHourMinutes = firstHour * MINUTES_PER_HOUR;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / MINUTES_PER_HOUR) * pixelsPerHour;
  const height = (duration / MINUTES_PER_HOUR) * pixelsPerHour;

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
  const { start: startDate, end: endDate } = parseEventDateRange(event);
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
    const visibleStartMinutes = visibleHoursRange.from * MINUTES_PER_HOUR;
    const visibleEndMinutes = visibleHoursRange.to * MINUTES_PER_HOUR;
    const visibleRangeMinutes = visibleEndMinutes - visibleStartMinutes;
    top = ((startMinutes - visibleStartMinutes) / visibleRangeMinutes) * 100;
    height = (durationMinutes / visibleRangeMinutes) * 100;
  } else {
    top = (startMinutes / MINUTES_PER_DAY) * 100;
    height = (durationMinutes / MINUTES_PER_DAY) * 100;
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

  for (const event of events) {
    const { start: startDate, end: endTime } = parseEventDateRange(event);
    const spansMultipleDays =
      getDateKeyInTimeZone(startDate, timeZone) !==
      getDateKeyInTimeZone(endTime, timeZone);

    if (spansMultipleDays) {
      earliestEventHour = 0;
      latestEventHour = 24;
      continue;
    }

    const { hour: startHour } = timeZone
      ? getTimePartsInTimeZone(startDate, timeZone)
      : { hour: startDate.getHours() };
    const { hour: endHourBase, minute: endMinute } = timeZone
      ? getTimePartsInTimeZone(endTime, timeZone)
      : { hour: endTime.getHours(), minute: endTime.getMinutes() };

    const endHour = endHourBase + (endMinute > 0 ? 1 : 0);
    if (startHour < earliestEventHour) {
      earliestEventHour = startHour;
    }
    if (endHour > latestEventHour) {
      latestEventHour = endHour;
    }
  }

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
  const currentYear = selectedDate.getFullYear();
  const currentMonth = selectedDate.getMonth();

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfMonth = getFirstDayOfMonth(
    currentYear,
    currentMonth,
    weekStartsOn
  );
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
    TOTAL_MONTH_CELLS - prevMonthCells.length - currentMonthCells.length;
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
      const { start: eventStartDate } = parseEventDateRange(event);

      return getDateKeyInTimeZone(eventStartDate, timeZone) === dayKey;
    })
    .sort(compareEventStartAscending)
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
  const selectedDateDayKey = getDateKeyFromLocalDate(selectedDate);
  const selectedDateMonth = selectedDate.getMonth() + 1;
  const selectedDateYear = selectedDate.getFullYear();

  let rangeDateKeys: Set<string> | null = null;
  let rangeWindowStart: Date | null = null;
  let rangeWindowEnd: Date | null = null;
  if (view === 'range') {
    const rangeStart = getRangeStartDate(selectedDate, rangeDays, weekStartsOn);
    if (timeZone) {
      rangeWindowStart = createDateInTimeZone(
        {
          year: rangeStart.getFullYear(),
          month: rangeStart.getMonth() + 1,
          day: rangeStart.getDate(),
          hour: 0,
          minute: 0
        },
        timeZone
      );
      const rangeEndDate = addDays(rangeStart, rangeDays);
      rangeWindowEnd = createDateInTimeZone(
        {
          year: rangeEndDate.getFullYear(),
          month: rangeEndDate.getMonth() + 1,
          day: rangeEndDate.getDate(),
          hour: 0,
          minute: 0
        },
        timeZone
      );
    } else {
      rangeWindowStart = startOfDay(rangeStart);
      rangeWindowEnd = startOfDay(addDays(rangeStart, rangeDays));
    }
    rangeDateKeys = new Set(
      Array.from({ length: rangeDays }, (_, i) =>
        getDateKeyFromLocalDate(addDays(rangeStart, i))
      )
    );
  }

  let doctorWindowStart: Date | null = null;
  let doctorWindowEnd: Date | null = null;
  if (view === 'doctor') {
    if (timeZone) {
      doctorWindowStart = createDateInTimeZone(
        {
          year: selectedDate.getFullYear(),
          month: selectedDate.getMonth() + 1,
          day: selectedDate.getDate(),
          hour: 0,
          minute: 0
        },
        timeZone
      );
      const nextDay = addDays(selectedDate, 1);
      doctorWindowEnd = createDateInTimeZone(
        {
          year: nextDay.getFullYear(),
          month: nextDay.getMonth() + 1,
          day: nextDay.getDate(),
          hour: 0,
          minute: 0
        },
        timeZone
      );
    } else {
      doctorWindowStart = startOfDay(selectedDate);
      doctorWindowEnd = startOfDay(addDays(selectedDate, 1));
    }
  }

  return events.filter((event) => {
    const { start: eventStartDate, end: eventEndDate } =
      parseEventDateRange(event);
    const isUserMatch =
      selectedUserId === 'all' || event.user.id === selectedUserId;
    if (!isUserMatch) {
      return false;
    }

    switch (view) {
      case 'month': {
        const eventParts = getDatePartsInTimeZone(eventStartDate, timeZone);

        return (
          eventParts.year === selectedDateYear &&
          eventParts.month === selectedDateMonth
        );
      }
      case 'range': {
        if (rangeWindowStart && rangeWindowEnd) {
          return (
            eventStartDate < rangeWindowEnd && eventEndDate > rangeWindowStart
          );
        }

        const eventDayKey = getDateKeyInTimeZone(eventStartDate, timeZone);

        return Boolean(rangeDateKeys?.has(eventDayKey));
      }
      case 'doctor': {
        if (doctorWindowStart && doctorWindowEnd) {
          return (
            eventStartDate < doctorWindowEnd && eventEndDate > doctorWindowStart
          );
        }

        const eventDayKey = getDateKeyInTimeZone(eventStartDate, timeZone);

        return eventDayKey === selectedDateDayKey;
      }
      default:
        return false;
    }
  });
}

function findAvailableSlotFromCandidates(params: {
  candidateTimes: Date[];
  direction: 'forward' | 'backward';
  boundary: Date;
  duration: number;
  events: CalendarEvent[];
  dentistId: string | undefined;
  patientId: string | undefined;
  excludeEventId: CalendarEvent['id'];
}): Date | null {
  for (const candidateTime of params.candidateTimes) {
    if (params.direction === 'forward') {
      const candidateStart = snapDateMinutes(candidateTime, 'ceil');
      const candidateEnd = addMinutes(candidateStart, params.duration);
      if (candidateEnd > params.boundary) {
        continue;
      }

      const candidateConflicts = getConflictingEvents(
        params.events,
        candidateStart,
        candidateEnd,
        params.dentistId,
        params.patientId,
        params.excludeEventId
      );
      if (candidateConflicts.length === 0) {
        return candidateStart;
      }
      continue;
    }

    const candidateEnd = snapDateMinutes(candidateTime, 'floor');
    const candidateStart = subMinutes(candidateEnd, params.duration);
    if (candidateStart < params.boundary) {
      continue;
    }

    const candidateConflicts = getConflictingEvents(
      params.events,
      candidateStart,
      candidateEnd,
      params.dentistId,
      params.patientId,
      params.excludeEventId
    );
    if (candidateConflicts.length === 0) {
      return candidateStart;
    }
  }

  return null;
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
    if (event.id === excludeEventId) {
      return false;
    }

    const { start: eventStart, end: eventEnd } = parseEventDateRange(event);

    const hasTimeOverlap = doTimesOverlap(
      proposedStart,
      proposedEnd,
      eventStart,
      eventEnd
    );

    if (!hasTimeOverlap) {
      return false;
    }

    return isMatchingResource(event, dentistId, patientId);
  });
}

export function findNearestAvailableSlot(
  events: CalendarEvent[],
  proposedStart: Date,
  duration: number,
  dentistId: string | undefined,
  patientId: string | undefined,
  excludeEventId: CalendarEvent['id'],
  direction: SlotSearchDirection = 'both'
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

  const relevantEvents = getRelevantEvents(
    events,
    excludeEventId,
    dentistId,
    patientId
  );

  const dayStart = startOfDay(proposedStart);
  const dayEnd = endOfDay(proposedStart);

  let forwardSlot: Date | null = null;
  let backwardSlot: Date | null = null;

  if (direction === 'both' || direction === 'forward') {
    const sortedAfter = relevantEvents
      .map((event) => parseEventDateRange(event).end)
      .filter((endTime) => endTime >= proposedStart && endTime <= dayEnd)
      .sort((a, b) => a.getTime() - b.getTime());

    forwardSlot = findAvailableSlotFromCandidates({
      candidateTimes: sortedAfter,
      direction: 'forward',
      boundary: dayEnd,
      duration,
      events,
      dentistId,
      patientId,
      excludeEventId
    });
  }

  if (direction === 'both' || direction === 'backward') {
    const sortedBefore = relevantEvents
      .map((event) => parseEventDateRange(event).start)
      .filter(
        (startTime) => startTime <= proposedStart && startTime >= dayStart
      )
      .sort((a, b) => b.getTime() - a.getTime());

    backwardSlot = findAvailableSlotFromCandidates({
      candidateTimes: sortedBefore,
      direction: 'backward',
      boundary: dayStart,
      duration,
      events,
      dentistId,
      patientId,
      excludeEventId
    });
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

export type ResizeBoundaryMode = 'day' | 'none';

export function getMaxResizeEndTime(
  events: CalendarEvent[],
  eventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined,
  currentEndTime: Date,
  boundaryMode: ResizeBoundaryMode = 'day'
): Date {
  const dayEnd = endOfDay(currentEndTime);
  let maxEndTime =
    boundaryMode === 'none' ? new Date(8640000000000000) : dayEnd;

  const relevantEvents = getRelevantEvents(
    events,
    eventId,
    dentistId,
    patientId
  );

  for (const event of relevantEvents) {
    const { start: eventStart } = parseEventDateRange(event);
    if (eventStart >= currentEndTime && eventStart < maxEndTime) {
      maxEndTime = eventStart;
    }
  }

  return maxEndTime;
}

export function getMinResizeStartTime(
  events: CalendarEvent[],
  eventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined,
  currentStartTime: Date,
  boundaryMode: ResizeBoundaryMode = 'day'
): Date {
  const dayStart = startOfDay(currentStartTime);
  let minStartTime =
    boundaryMode === 'none' ? new Date(-8640000000000000) : dayStart;

  const relevantEvents = getRelevantEvents(
    events,
    eventId,
    dentistId,
    patientId
  );

  for (const event of relevantEvents) {
    const { end: eventEnd } = parseEventDateRange(event);
    if (eventEnd <= currentStartTime && eventEnd > minStartTime) {
      minStartTime = eventEnd;
    }
  }

  return minStartTime;
}
