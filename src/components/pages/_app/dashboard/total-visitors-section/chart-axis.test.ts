import { describe, expect, test } from 'bun:test';

import {
  buildCashFlowYAxisLabels,
  getCashFlowAxisGapClass,
  getCashFlowGuideLineClassName,
  getCashFlowAxisLayoutDirection,
  getCashFlowAxisLabelPositionClass,
  getCashFlowAxisRailDirection,
  getCashFlowAxisRailFlexDirection,
  getCashFlowXAxisPadding,
  getCashFlowXAxisStroke,
  getCashFlowYAxisScale
} from './chart-axis';

describe('getCashFlowYAxisScale', () => {
  test('returns the empty dashboard scale when there is no data', () => {
    expect(getCashFlowYAxisScale(0)).toEqual({
      domain: [0, 400],
      ticks: [100, 200, 300, 400]
    });
  });

  test('rounds mid-range values up to a clean four-step scale', () => {
    expect(getCashFlowYAxisScale(351)).toEqual({
      domain: [0, 400],
      ticks: [100, 200, 300, 400]
    });
  });

  test('uses larger clean steps for higher values', () => {
    expect(getCashFlowYAxisScale(1200)).toEqual({
      domain: [0, 1500],
      ticks: [500, 1000, 1500]
    });
  });
});

describe('buildCashFlowYAxisLabels', () => {
  test('positions labels across the plotted chart height', () => {
    expect(
      buildCashFlowYAxisLabels([0, 400], [100, 200, 300, 400], 200)
    ).toEqual([
      { topPercent: 63.75, value: 100 },
      { topPercent: 44.5, value: 200 },
      { topPercent: 25.25, value: 300 },
      { topPercent: 6, value: 400 }
    ]);
  });
});

describe('getCashFlowAxisRailFlexDirection', () => {
  test('keeps the price rail on the start edge for LTR and RTL', () => {
    expect(getCashFlowAxisRailFlexDirection(false)).toBe('flex-row');
    expect(getCashFlowAxisRailFlexDirection(true)).toBe('flex-row-reverse');
  });
});

describe('cash flow axis direction helpers', () => {
  test('uses a stable physical layout direction for the wrapper', () => {
    expect(getCashFlowAxisLayoutDirection()).toBe('ltr');
  });

  test('keeps label text direction aligned with the page direction', () => {
    expect(getCashFlowAxisRailDirection(false)).toBe('ltr');
    expect(getCashFlowAxisRailDirection(true)).toBe('rtl');
  });
});

describe('cash flow x-axis helpers', () => {
  test('adds endpoint padding so the series does not touch chart edges', () => {
    expect(getCashFlowXAxisPadding(true)).toEqual({ left: 8, right: 8 });
    expect(getCashFlowXAxisPadding(false)).toEqual({ left: 12, right: 12 });
  });

  test('uses the shared border color for the x-axis baseline and ticks', () => {
    expect(getCashFlowXAxisStroke()).toEqual({
      stroke: 'var(--border)',
      strokeWidth: 1
    });
  });
});

describe('cash flow axis spacing helpers', () => {
  test('keeps the label rail close to the chart', () => {
    expect(getCashFlowAxisGapClass()).toBe('gap-1');
  });

  test('anchors y-axis labels to the chart-facing edge of the rail', () => {
    expect(getCashFlowAxisLabelPositionClass()).toBe('end-0 text-end');
  });

  test('uses the shared subtle border style for horizontal guide lines', () => {
    expect(getCashFlowGuideLineClassName()).toBe('border-t border-border/50');
  });
});
