import { describe, expect, it } from 'vitest';
import {
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow
} from '@/utils/common/big-calendar-virtualization';

describe('getVisibleMinuteWindow', () => {
  it('calculates the visible window with overscan', () => {
    const result = getVisibleMinuteWindow(216, 432, 8, 120);
    expect(result).toEqual({
      start: 522,
      end: 1086
    });
  });

  it('clamps negative values to valid bounds', () => {
    const result = getVisibleMinuteWindow(-10, -20, 0, 120);
    expect(result).toEqual({
      start: 0,
      end: 120
    });
  });
});

describe('eventIntersectsMinuteWindow', () => {
  it('returns true when event overlaps the window', () => {
    expect(eventIntersectsMinuteWindow(600, 660, 630, 720)).toBe(true);
  });

  it('returns false when event only touches the window edge', () => {
    expect(eventIntersectsMinuteWindow(600, 630, 630, 720)).toBe(false);
    expect(eventIntersectsMinuteWindow(720, 780, 630, 720)).toBe(false);
  });
});
