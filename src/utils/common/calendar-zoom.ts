import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEPS
} from '@/constants/common/calendar-zoom';

export {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEP,
  CALENDAR_ZOOM_STEPS
} from '@/constants/common/calendar-zoom';

function clampCalendarZoom(value: number): number {
  return Math.min(CALENDAR_ZOOM_MAX, Math.max(CALENDAR_ZOOM_MIN, value));
}

export function snapCalendarZoom(value: number): number {
  const clamped = clampCalendarZoom(value);

  let closest = CALENDAR_ZOOM_STEPS[0];
  let minDist = Math.abs(clamped - closest);

  for (let i = 1; i < CALENDAR_ZOOM_STEPS.length; i++) {
    const dist = Math.abs(clamped - CALENDAR_ZOOM_STEPS[i]);
    if (dist < minDist) {
      minDist = dist;
      closest = CALENDAR_ZOOM_STEPS[i];
    }
  }

  return closest;
}

export function getAdjacentCalendarZoom(
  current: number,
  direction: 'in' | 'out'
): number {
  const snappedCurrent = snapCalendarZoom(current);
  const currentIndex = CALENDAR_ZOOM_STEPS.indexOf(snappedCurrent);
  if (currentIndex < 0) {
    return snappedCurrent;
  }

  const nextIndex =
    direction === 'in'
      ? Math.min(currentIndex + 1, CALENDAR_ZOOM_STEPS.length - 1)
      : Math.max(currentIndex - 1, 0);

  return CALENDAR_ZOOM_STEPS[nextIndex];
}
