import { describe, expect, test } from 'bun:test';
import {
  resolveDisplayedTotalRows,
  shouldCaptureStableTotalRows
} from './entries-counter';

describe('entries counter loading retention', () => {
  test('keeps a previous count while the next filter is loading with no rows yet', () => {
    expect(
      resolveDisplayedTotalRows({
        totalRows: 0,
        isLoading: true,
        stableTotalRows: { totalRows: 24, hasValue: true }
      })
    ).toBe(24);
  });

  test('keeps a previous zero count instead of treating it like no snapshot', () => {
    expect(
      resolveDisplayedTotalRows({
        totalRows: 0,
        isLoading: true,
        stableTotalRows: { totalRows: 0, hasValue: true }
      })
    ).toBe(0);
  });

  test('captures non-zero counts even while a background fetch flag is still active', () => {
    expect(
      shouldCaptureStableTotalRows({
        totalRows: 24,
        isLoading: false,
        isFetching: true
      })
    ).toBe(true);
  });

  test('captures a rendered zero count even while a background fetch flag is still active', () => {
    expect(
      shouldCaptureStableTotalRows({
        totalRows: 0,
        isLoading: false,
        isFetching: true
      })
    ).toBe(true);
  });
});
