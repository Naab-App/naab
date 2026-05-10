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

const EMPTY_CHART_DOMAIN: [number, number] = [0, 400];
const EMPTY_CHART_TICKS = [100, 200, 300, 400];
const TARGET_TICK_COUNT = 4;
const CASH_FLOW_X_AXIS_PADDING_MOBILE = 8;
const CASH_FLOW_X_AXIS_PADDING_DESKTOP = 12;

export function getCashFlowAxisLayoutDirection() {
  return 'ltr' as const;
}

export function getCashFlowAxisRailDirection(isRTL: boolean) {
  return isRTL ? 'rtl' : 'ltr';
}

export function getCashFlowAxisRailFlexDirection(isRTL: boolean) {
  return isRTL ? 'flex-row-reverse' : 'flex-row';
}

export function getCashFlowAxisGapClass() {
  return 'gap-1' as const;
}

export function getCashFlowAxisLabelPositionClass() {
  return 'end-0 text-end' as const;
}

export function getCashFlowGuideLineClassName() {
  return 'border-t border-border/50' as const;
}

export function getCashFlowXAxisPadding(isMobile: boolean) {
  const padding = isMobile
    ? CASH_FLOW_X_AXIS_PADDING_MOBILE
    : CASH_FLOW_X_AXIS_PADDING_DESKTOP;

  return { left: padding, right: padding };
}

export function getCashFlowXAxisStroke() {
  return {
    stroke: 'var(--border)',
    strokeWidth: 1
  } as const;
}

export function shouldReverseCashFlowXAxis(isRTL: boolean) {
  return !isRTL;
}

export function getCashFlowDataIndexFromVisualIndex(
  visualIndex: number,
  dataLength: number,
  isXAxisReversed: boolean
) {
  return isXAxisReversed ? dataLength - 1 - visualIndex : visualIndex;
}

function getNiceStep(value: number) {
  if (!Number.isFinite(value) || value <= 0) {
    return 1;
  }

  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;

  if (fraction <= 1) return base;
  if (fraction <= 2) return 2 * base;
  if (fraction <= 2.5) return 2.5 * base;
  if (fraction <= 5) return 5 * base;

  return 10 * base;
}

export function getCashFlowYAxisScale(maxValue: number): CashFlowYAxisScale {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return {
      domain: EMPTY_CHART_DOMAIN,
      ticks: EMPTY_CHART_TICKS
    };
  }

  const step = getNiceStep(maxValue / TARGET_TICK_COUNT);
  const tickCount = Math.max(1, Math.ceil(maxValue / step));
  const topValue = step * tickCount;

  return {
    domain: [0, topValue],
    ticks: Array.from({ length: tickCount }, (_, index) => step * (index + 1))
  };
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

  if (maxValue <= minValue || usableHeight <= 0) {
    return [];
  }

  return ticks
    .filter((value) => value >= minValue && value <= maxValue)
    .map((value) => {
      const ratio = (value - minValue) / (maxValue - minValue);
      const topPx =
        CASH_FLOW_CHART_MARGIN_TOP + usableHeight - ratio * usableHeight;

      return {
        value,
        topPercent: Number(((topPx / chartHeight) * 100).toFixed(2))
      };
    });
}
