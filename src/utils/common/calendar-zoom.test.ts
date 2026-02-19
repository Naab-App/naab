import { describe, expect, it } from 'vitest';
import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  getAdjacentCalendarZoom,
  snapCalendarZoom
} from '@/utils/common/calendar-zoom';

describe('snapCalendarZoom', () => {
  it('snaps to the nearest step', () => {
    expect(snapCalendarZoom(1.12)).toBe(1);
    expect(snapCalendarZoom(1.13)).toBe(1.25);
  });

  it('clamps values below and above bounds', () => {
    expect(snapCalendarZoom(-5)).toBe(CALENDAR_ZOOM_MIN);
    expect(snapCalendarZoom(10)).toBe(CALENDAR_ZOOM_MAX);
  });
});

describe('getAdjacentCalendarZoom', () => {
  it('increments by one step when zooming in', () => {
    expect(getAdjacentCalendarZoom(1, 'in')).toBe(1.25);
    expect(getAdjacentCalendarZoom(1.12, 'in')).toBe(1.25);
  });

  it('decrements by one step when zooming out', () => {
    expect(getAdjacentCalendarZoom(1, 'out')).toBe(0.75);
    expect(getAdjacentCalendarZoom(1.12, 'out')).toBe(0.75);
  });

  it('stays at bounds without overflowing', () => {
    expect(getAdjacentCalendarZoom(CALENDAR_ZOOM_MIN, 'out')).toBe(
      CALENDAR_ZOOM_MIN
    );
    expect(getAdjacentCalendarZoom(CALENDAR_ZOOM_MAX, 'in')).toBe(
      CALENDAR_ZOOM_MAX
    );
  });
});
