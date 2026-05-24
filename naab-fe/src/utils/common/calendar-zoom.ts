export {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEP
} from '@/constants/common/calendar-zoom';

import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEPS
} from '@/constants/common/calendar-zoom';

export function snapCalendarZoom(value: number): number {
  const clamped = Math.min(
    CALENDAR_ZOOM_MAX,
    Math.max(CALENDAR_ZOOM_MIN, value)
  );

  return CALENDAR_ZOOM_STEPS.reduce((closest, step) =>
    Math.abs(clamped - step) < Math.abs(clamped - closest) ? step : closest
  );
}

export function getAdjacentCalendarZoom(
  current: number,
  direction: 'in' | 'out'
): number {
  const index = CALENDAR_ZOOM_STEPS.indexOf(snapCalendarZoom(current));
  const next = index + (direction === 'in' ? 1 : -1);

  return CALENDAR_ZOOM_STEPS[
    Math.min(Math.max(next, 0), CALENDAR_ZOOM_STEPS.length - 1)
  ];
}
