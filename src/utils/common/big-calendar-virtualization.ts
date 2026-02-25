import type { CalendarEvent } from '@/@types/common/big-calendar';
import { parseISO } from 'date-fns';
import { DEFAULT_PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const EVENT_WINDOW_OVERSCAN_MINUTES = 120;

export interface MinuteWindow {
  start: number;
  end: number;
}

export interface EventTimeMeta {
  id: CalendarEvent['id'];
  startMinutes: number;
  endMinutes: number;
  dayKey: string;
  doctorId?: string;
}

export function getVisibleMinuteWindow(
  scrollTop: number,
  viewportHeight: number,
  earliestEventHour: number,
  overscanMinutes: number,
  pixelsPerHour = DEFAULT_PIXELS_PER_HOUR
): MinuteWindow {
  if (viewportHeight <= 0) {
    return { start: 0, end: MINUTES_PER_DAY };
  }

  const safeScrollTop = Math.max(0, scrollTop);
  const safeOverscan = Math.max(0, overscanMinutes);

  const visibleStartMinutes =
    earliestEventHour * MINUTES_PER_HOUR +
    (safeScrollTop / pixelsPerHour) * MINUTES_PER_HOUR;
  const visibleEndMinutes =
    earliestEventHour * MINUTES_PER_HOUR +
    ((safeScrollTop + viewportHeight) / pixelsPerHour) * MINUTES_PER_HOUR;

  return {
    start: Math.max(0, Math.floor(visibleStartMinutes - safeOverscan)),
    end: Math.min(MINUTES_PER_DAY, Math.ceil(visibleEndMinutes + safeOverscan))
  };
}

export function toMinutesFromStartOfDay(
  dateIso: string,
  timeZone?: string
): number {
  const date = parseISO(dateIso);
  const { hour, minute } = timeZone
    ? getTimePartsInTimeZone(date, timeZone)
    : {
        hour: date.getHours(),
        minute: date.getMinutes()
      };

  return hour * MINUTES_PER_HOUR + minute;
}

export function eventIntersectsMinuteWindow(
  startMinutes: number,
  endMinutes: number,
  windowStart: number,
  windowEnd: number
): boolean {
  const normalizedEnd =
    endMinutes > startMinutes ? endMinutes : startMinutes + 1;

  return startMinutes < windowEnd && normalizedEnd > windowStart;
}

export function buildEventTimeMeta(
  event: CalendarEvent,
  timeZone?: string
): EventTimeMeta {
  const startMinutes = toMinutesFromStartOfDay(event.startDate, timeZone);
  const endMinutes = toMinutesFromStartOfDay(event.endDate, timeZone);

  return {
    id: event.id,
    startMinutes,
    endMinutes: endMinutes > startMinutes ? endMinutes : startMinutes + 1,
    dayKey: getDateKeyInTimeZone(parseISO(event.startDate), timeZone),
    doctorId: event.dentistId
  };
}
