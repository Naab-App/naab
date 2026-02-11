import type { Range } from '@tanstack/react-virtual';
import { defaultRangeExtractor } from '@tanstack/react-virtual';
import { parseISO } from 'date-fns';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const IDLE_ROW_OVERSCAN = 4;
export const DRAG_ROW_OVERSCAN = 10;
export const IDLE_COLUMN_OVERSCAN = 2;
export const DRAG_COLUMN_OVERSCAN = 5;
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
  overscanMinutes: number
): MinuteWindow {
  const safeScrollTop = Math.max(0, scrollTop);
  const safeViewportHeight = Math.max(0, viewportHeight);
  const safeOverscan = Math.max(0, overscanMinutes);

  const visibleStartMinutes =
    earliestEventHour * MINUTES_PER_HOUR +
    (safeScrollTop / PIXELS_PER_HOUR) * MINUTES_PER_HOUR;
  const visibleEndMinutes =
    earliestEventHour * MINUTES_PER_HOUR +
    ((safeScrollTop + safeViewportHeight) / PIXELS_PER_HOUR) * MINUTES_PER_HOUR;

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

export function createPinnedRangeExtractor(pinnedIndexes: number[]) {
  const normalizedPinnedIndexes = Array.from(
    new Set(
      pinnedIndexes.filter(
        (index) =>
          Number.isInteger(index) && Number.isFinite(index) && index >= 0
      )
    )
  ).sort((a, b) => a - b);

  return (range: Range): number[] => {
    const baseIndexes = defaultRangeExtractor(range);
    if (normalizedPinnedIndexes.length === 0) {
      return baseIndexes;
    }

    const mergedIndexes = new Set(baseIndexes);
    for (const index of normalizedPinnedIndexes) {
      if (index < range.count) {
        mergedIndexes.add(index);
      }
    }

    return Array.from(mergedIndexes).sort((a, b) => a - b);
  };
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
