import type {
  CashFlowYAxisLabel,
  CashFlowYAxisScale
} from '@/@types/pages/_app/dashboard/total-visitors-section/chart-axis';
import {
  CASH_FLOW_CHART_MARGIN_BOTTOM,
  CASH_FLOW_CHART_MARGIN_TOP,
  CASH_FLOW_X_AXIS_HEIGHT
} from '@/constants/pages/_app/dashboard';

export type {
  CashFlowYAxisLabel,
  CashFlowYAxisScale
} from '@/@types/pages/_app/dashboard/total-visitors-section/chart-axis';

export {
  CASH_FLOW_CHART_MARGIN_BOTTOM,
  CASH_FLOW_CHART_MARGIN_TOP,
  CASH_FLOW_X_AXIS_HEIGHT
} from '@/constants/pages/_app/dashboard';

const EMPTY_Y_AXIS_SCALE: CashFlowYAxisScale = {
  domain: [0, 400],
  ticks: [100, 200, 300, 400]
};

export const getCashFlowAxisLayoutDirection = () => 'ltr' as const;
export const getCashFlowAxisRailDirection = (isRTL: boolean) =>
  isRTL ? ('rtl' as const) : ('ltr' as const);
export const getCashFlowAxisRailFlexDirection = (isRTL: boolean) =>
  isRTL ? ('flex-row-reverse' as const) : ('flex-row' as const);
export const getCashFlowAxisGapClass = () => 'gap-1' as const;
export const getCashFlowAxisLabelPositionClass = () => 'end-0 text-end' as const;
export const getCashFlowGuideLineClassName = () =>
  'border-t border-border/50' as const;
export const getCashFlowXAxisStroke = () =>
  ({ stroke: 'var(--border)', strokeWidth: 1 }) as const;
export const getCashFlowXAxisPadding = (isMobile: boolean) => {
  const padding = isMobile ? 8 : 12;

  return { left: padding, right: padding };
};
export const shouldReverseCashFlowXAxis = (isRTL: boolean) => !isRTL;
export const getCashFlowDataIndexFromVisualIndex = (
  visualIndex: number,
  dataLength: number,
  isXAxisReversed: boolean
) => (isXAxisReversed ? dataLength - 1 - visualIndex : visualIndex);

function getNiceStep(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 1;

  const base = 10 ** Math.floor(Math.log10(value));
  const fraction = value / base;

  if (fraction <= 1) return base;
  if (fraction <= 2) return 2 * base;
  if (fraction <= 2.5) return 2.5 * base;
  if (fraction <= 5) return 5 * base;

  return 10 * base;
}

export function getCashFlowYAxisScale(maxValue: number): CashFlowYAxisScale {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return EMPTY_Y_AXIS_SCALE;
  }

  const step = getNiceStep(maxValue / 4);
  const tickCount = Math.max(1, Math.ceil(maxValue / step));
  const topValue = step * tickCount;

  return {
    domain: [0, topValue],
    ticks: Array.from({ length: tickCount }, (_, index) => step * (index + 1))
  };
}

function pickEvenlySpacedIndices(length: number, maxTicks: number): number[] {
  if (length === 0) return [];
  if (length === 1) return [0];
  if (length <= maxTicks) return Array.from({ length }, (_, i) => i);

  const indices = new Set<number>();
  indices.add(0);
  indices.add(length - 1);
  for (let i = 1; i <= maxTicks - 2; i++) {
    indices.add(Math.round((i * (length - 1)) / (maxTicks - 1)));
  }

  return [...indices].sort((a, b) => a - b);
}

export function pickCashFlowXAxisTickValues(
  items: Array<{ originalDate?: string }>,
  maxTicks: number
): string[] {
  const indices = pickEvenlySpacedIndices(items.length, maxTicks);

  return [...indices]
    .map((i) => items[i]?.originalDate)
    .filter((value): value is string => !!value)
    .sort((a, b) => a.localeCompare(b));
}

export function buildCashFlowYAxisLabels(
  domain: [number, number],
  ticks: number[],
  chartHeight: number
): CashFlowYAxisLabel[] {
  const [minValue, maxValue] = domain;
  const usableHeight =
    chartHeight -
    CASH_FLOW_CHART_MARGIN_TOP -
    CASH_FLOW_CHART_MARGIN_BOTTOM -
    CASH_FLOW_X_AXIS_HEIGHT;
  const valueRange = maxValue - minValue;

  if (valueRange <= 0 || usableHeight <= 0) {
    return [];
  }

  return ticks.map((value) => {
    const ratio = (value - minValue) / valueRange;
    const topPx =
      CASH_FLOW_CHART_MARGIN_TOP + usableHeight - ratio * usableHeight;

    return {
      value,
      topPercent: Number(((topPx / chartHeight) * 100).toFixed(2))
    };
  });
}
