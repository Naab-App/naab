import type { MinuteWindow } from '@/@types/common/utils/big-calendar-virtualization';
import { DEFAULT_PIXELS_PER_HOUR } from '@/constants/common/big-calendar';

const MINUTES_PER_DAY = 24 * 60;

export { EVENT_WINDOW_OVERSCAN_MINUTES } from '@/constants/common/big-calendar';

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

  const overscan = Math.max(0, overscanMinutes);
  const scroll = Math.max(0, scrollTop);
  const base = earliestEventHour * 60;
  const scale = 60 / pixelsPerHour;

  return {
    start: Math.max(0, Math.floor(base + scroll * scale - overscan)),
    end: Math.min(
      MINUTES_PER_DAY,
      Math.ceil(base + (scroll + viewportHeight) * scale + overscan)
    )
  };
}

export function eventIntersectsMinuteWindow(
  startMinutes: number,
  endMinutes: number,
  windowStart: number,
  windowEnd: number
): boolean {
  return (
    startMinutes < windowEnd &&
    Math.max(endMinutes, startMinutes + 1) > windowStart
  );
}
