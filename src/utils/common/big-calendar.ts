import type {
  CalendarCell,
  CalendarEvent,
  CalendarEventWithPosition,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import type {
  CalculateOverlapLayoutOptions,
  CalendarEventTimeLike,
  CalendarEventTimeLikeWithId,
  EventDateRange,
  NavigationDirection,
  OverlapCluster,
  OverlapLayoutEntry,
  OverlapLayoutResult,
  OverlapPosition,
  ResizeBoundaryMode,
  SlotSearchDirection
} from '@/@types/common/utils/big-calendar';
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
  DEFAULT_PIXELS_PER_HOUR,
  MINUTES_PER_SNAP,
  PIXELS_PER_HOUR
} from '@/constants/common/big-calendar';
import {
  createDateInTimeZone,
  getDateKeyFromDate,
  getDateKeyInTimeZone,
  getDatePartsInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

export type {
  CalculateOverlapLayoutOptions,
  ForcedOverlapLane,
  OverlapCluster,
  OverlapLayoutResult,
  OverlapPosition,
  ResizeBoundaryMode
} from '@/@types/common/utils/big-calendar';

export {
  CLICK_SLOT_MINUTES,
  CLICK_SLOTS_PER_HOUR,
  DEFAULT_PIXELS_PER_HOUR,
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  MINUTES_PER_SNAP,
  PIXELS_PER_HOUR,
  SLOTS_PER_HOUR,
  TIME_SLOT_MINUTES
} from '@/constants/common/big-calendar';

export function getPixelsPerHour(zoom: number): number {
  return DEFAULT_PIXELS_PER_HOUR * zoom;
}
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const TOTAL_MONTH_CELLS = 42;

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
  return !!(
    (dentistId && event.dentistId === dentistId) ||
    (patientId && event.patientId === patientId)
  );
}

function getRelevantEvents(
  events: CalendarEvent[],
  excludedEventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined
): CalendarEvent[] {
  return events.filter(
    (event) =>
      event.id !== excludedEventId &&
      isMatchingResource(event, dentistId, patientId)
  );
}

function snapMinutes(value: number, mode: 'round' | 'ceil' | 'floor'): number {
  return Math[mode](value / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
}

function snapDateMinutes(date: Date, mode: 'ceil' | 'floor'): Date {
  const next = new Date(date);
  next.setMinutes(snapMinutes(next.getMinutes(), mode));

  return next;
}

function getSnappedVerticalDeltaMinutes(
  deltaY: number,
  date: Date,
  pixelsPerHour: number
): number {
  const originalMinutes = getMinutesFromDate(date);
  const rawDeltaMinutes = (deltaY / pixelsPerHour) * MINUTES_PER_HOUR;

  return (
    snapMinutes(originalMinutes + rawDeltaMinutes, 'round') - originalMinutes
  );
}

export function calculateSnappedMoveMinutes(
  deltaY: number,
  originalStartDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  return getSnappedVerticalDeltaMinutes(
    deltaY,
    originalStartDate,
    pixelsPerHour
  );
}

export function calculateSnappedResizeMinutes(
  deltaY: number,
  originalEndDate: Date,
  originalStartDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  const currentDuration = differenceInMinutes(
    originalEndDate,
    originalStartDate
  );

  return Math.max(
    MINUTES_PER_SNAP - currentDuration,
    getSnappedVerticalDeltaMinutes(deltaY, originalEndDate, pixelsPerHour)
  );
}

export function calculateSnappedResizeTopMinutes(
  deltaY: number,
  originalStartDate: Date,
  originalEndDate: Date,
  pixelsPerHour = PIXELS_PER_HOUR
): number {
  const currentDuration = differenceInMinutes(
    originalEndDate,
    originalStartDate
  );

  return Math.min(
    currentDuration - MINUTES_PER_SNAP,
    getSnappedVerticalDeltaMinutes(deltaY, originalStartDate, pixelsPerHour)
  );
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

function getDateWindowStart(date: Date, timeZone?: string): Date {
  return timeZone
    ? createDateInTimeZone(
        {
          year: date.getFullYear(),
          month: date.getMonth() + 1,
          day: date.getDate(),
          hour: 0,
          minute: 0
        },
        timeZone
      )
    : startOfDay(date);
}

function getDateWindow(date: Date, days: number, timeZone?: string) {
  return {
    start: getDateWindowStart(date, timeZone),
    end: getDateWindowStart(addDays(date, days), timeZone)
  };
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

function doEntriesOverlap(a: OverlapLayoutEntry, b: OverlapLayoutEntry) {
  return doTimesOverlap(a.start, a.end, b.start, b.end);
}

function compareOptionalOrder(
  a: number | undefined,
  b: number | undefined
): number {
  if (a !== undefined && b !== undefined) return a - b;

  return a !== undefined ? -1 : b !== undefined ? 1 : 0;
}

function compareEntriesByLayoutPriority(
  a: OverlapLayoutEntry,
  b: OverlapLayoutEntry,
  orderOverrides?: ReadonlyMap<CalendarEvent['id'], number>
) {
  return (
    compareOptionalOrder(
      orderOverrides?.get(a.event.id),
      orderOverrides?.get(b.event.id)
    ) || a.index - b.index
  );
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
      clusterEntries.reduce(
        (max, clusterEntry) =>
          Math.max(max, positions.get(clusterEntry.event.id)?.column ?? 0),
        0
      ) + 1;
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

    return (
      compareOptionalOrder(orderOverrides?.get(a), orderOverrides?.get(b)) ||
      (sourceIndices.get(a) ?? 0) - (sourceIndices.get(b) ?? 0)
    );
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

  const visibleStartMinutes = visibleHoursRange
    ? visibleHoursRange.from * MINUTES_PER_HOUR
    : 0;
  const visibleRangeMinutes = visibleHoursRange
    ? (visibleHoursRange.to - visibleHoursRange.from) * MINUTES_PER_HOUR
    : MINUTES_PER_DAY;
  const top =
    ((startMinutes - visibleStartMinutes) / visibleRangeMinutes) * 100;
  const height = (durationMinutes / visibleRangeMinutes) * 100;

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
    earliestEventHour = Math.min(earliestEventHour, startHour);
    latestEventHour = Math.max(latestEventHour, endHour);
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
  const dayKey = getDateKeyFromDate(date);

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
  const selectedDateMonth = selectedDate.getMonth() + 1;
  const selectedDateYear = selectedDate.getFullYear();
  const rangeWindow =
    view === 'range'
      ? getDateWindow(
          getRangeStartDate(selectedDate, rangeDays, weekStartsOn),
          rangeDays,
          timeZone
        )
      : null;
  const doctorWindow =
    view === 'doctor' ? getDateWindow(selectedDate, 1, timeZone) : null;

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
        return !!(
          rangeWindow &&
          eventStartDate < rangeWindow.end &&
          eventEndDate > rangeWindow.start
        );
      }
      case 'doctor': {
        return !!(
          doctorWindow &&
          eventStartDate < doctorWindow.end &&
          eventEndDate > doctorWindow.start
        );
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
  const isForward = params.direction === 'forward';

  for (const candidateTime of params.candidateTimes) {
    const candidateEnd = isForward
      ? addMinutes(snapDateMinutes(candidateTime, 'ceil'), params.duration)
      : snapDateMinutes(candidateTime, 'floor');
    const candidateStart = subMinutes(candidateEnd, params.duration);

    if (
      (isForward && candidateEnd > params.boundary) ||
      (!isForward && candidateStart < params.boundary)
    ) {
      continue;
    }

    if (
      !getConflictingEvents(
        params.events,
        candidateStart,
        candidateEnd,
        params.dentistId,
        params.patientId,
        params.excludeEventId
      ).length
    ) {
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
    const { start: eventStart, end: eventEnd } = parseEventDateRange(event);

    return (
      event.id !== excludeEventId &&
      doTimesOverlap(proposedStart, proposedEnd, eventStart, eventEnd) &&
      isMatchingResource(event, dentistId, patientId)
    );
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

  const findSlot = (slotDirection: Exclude<SlotSearchDirection, 'both'>) => {
    if (direction !== 'both' && direction !== slotDirection) return null;

    const isForward = slotDirection === 'forward';
    const candidateTimes = relevantEvents
      .map((event) => parseEventDateRange(event)[isForward ? 'end' : 'start'])
      .filter((time) =>
        isForward
          ? time >= proposedStart && time <= dayEnd
          : time <= proposedStart && time >= dayStart
      )
      .sort((a, b) =>
        isForward ? a.getTime() - b.getTime() : b.getTime() - a.getTime()
      );

    return findAvailableSlotFromCandidates({
      candidateTimes,
      direction: slotDirection,
      boundary: isForward ? dayEnd : dayStart,
      duration,
      events,
      dentistId,
      patientId,
      excludeEventId
    });
  };

  const forwardSlot = findSlot('forward');
  const backwardSlot = findSlot('backward');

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

  const startDate =
    findNearestAvailableSlot(
      events,
      proposedStart,
      durationMinutes,
      dentistId,
      patientId,
      NEW_EVENT_PLACEHOLDER_ID,
      'both'
    ) ?? proposedStart;

  return {
    startDate,
    endDate: addMinutes(startDate, durationMinutes)
  };
}

export function getMaxResizeEndTime(
  events: CalendarEvent[],
  eventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined,
  currentEndTime: Date,
  boundaryMode: ResizeBoundaryMode = 'day'
): Date {
  return getRelevantEvents(events, eventId, dentistId, patientId).reduce(
    (maxEndTime, event) => {
      const { start: eventStart } = parseEventDateRange(event);

      return eventStart >= currentEndTime && eventStart < maxEndTime
        ? eventStart
        : maxEndTime;
    },
    boundaryMode === 'none'
      ? new Date(8640000000000000)
      : endOfDay(currentEndTime)
  );
}

export function getMinResizeStartTime(
  events: CalendarEvent[],
  eventId: CalendarEvent['id'],
  dentistId: string | undefined,
  patientId: string | undefined,
  currentStartTime: Date,
  boundaryMode: ResizeBoundaryMode = 'day'
): Date {
  return getRelevantEvents(events, eventId, dentistId, patientId).reduce(
    (minStartTime, event) => {
      const { end: eventEnd } = parseEventDateRange(event);

      return eventEnd <= currentStartTime && eventEnd > minStartTime
        ? eventEnd
        : minStartTime;
    },
    boundaryMode === 'none'
      ? new Date(-8640000000000000)
      : startOfDay(currentStartTime)
  );
}
