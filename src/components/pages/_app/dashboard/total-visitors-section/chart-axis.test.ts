import { describe, expect, test } from 'bun:test';
import {
  getCashFlowDataIndexFromVisualIndex,
  shouldReverseCashFlowXAxis
} from './chart-axis';

describe('cash flow chart x-axis direction', () => {
  test('places the newest bucket on the layout start side', () => {
    expect(shouldReverseCashFlowXAxis(false)).toBe(true);
    expect(shouldReverseCashFlowXAxis(true)).toBe(false);
  });

  test('maps touch positions through the same visual direction as the x-axis', () => {
    expect(getCashFlowDataIndexFromVisualIndex(0, 12, true)).toBe(11);
    expect(getCashFlowDataIndexFromVisualIndex(11, 12, true)).toBe(0);
    expect(getCashFlowDataIndexFromVisualIndex(0, 12, false)).toBe(0);
    expect(getCashFlowDataIndexFromVisualIndex(11, 12, false)).toBe(11);
  });
});
