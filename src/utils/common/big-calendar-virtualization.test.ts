import { describe, expect, it } from 'vitest';

import {
  createPinnedRangeExtractor,
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow
} from './big-calendar-virtualization';

describe('getVisibleMinuteWindow', () => {
  it('calculates the visible window with overscan', () => {
    const result = getVisibleMinuteWindow(216, 432, 8, 120);
    expect(result).toEqual({
      start: 420,
      end: 780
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

describe('createPinnedRangeExtractor', () => {
  it('deduplicates and sorts pinned indexes while respecting range count', () => {
    const extractor = createPinnedRangeExtractor([10, 2, 2, -1, 100]);
    const result = extractor({
      startIndex: 4,
      endIndex: 6,
      overscan: 1,
      count: 20
    });

    expect(result).toEqual([2, 3, 4, 5, 6, 7, 10]);
  });
});
