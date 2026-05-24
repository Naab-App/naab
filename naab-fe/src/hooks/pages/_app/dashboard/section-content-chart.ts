import {
  type PointerEvent,
  type TouchEvent,
  useCallback,
  useMemo,
  useRef,
  useState
} from 'react';
import type { ChartMouseEvent } from '@/@types/pages/_app/dashboard/total-visitors-section/section-content-chart';
import {
  buildCashFlowYAxisLabels,
  getCashFlowDataIndexFromVisualIndex,
  getCashFlowXAxisPadding,
  shouldReverseCashFlowXAxis
} from '@/components/pages/_app/dashboard/total-visitors-section/chart-axis';
import type { SectionContentHook } from '@/hooks/pages/_app/dashboard/section-content';
import { formatCurrency } from '@/utils/common/currency';

interface UseSectionContentChartProps {
  sectionContent: SectionContentHook;
}

interface ChartTooltipPoint {
  originalDate?: string;
  periodEnd?: string;
  isWeekly?: boolean;
  isMonthly?: boolean;
  label?: string;
  profit?: number | string;
}

function parseChartDate(value?: string): Date | null {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTooltipPointLabel(
  point: ChartTooltipPoint,
  dailyFormatter: Intl.DateTimeFormat,
  monthlyFormatter: Intl.DateTimeFormat
): string {
  const startDate = parseChartDate(point.originalDate);
  if (!startDate) {
    return point.label ?? '';
  }

  if (point.isMonthly) {
    return monthlyFormatter.format(startDate);
  }

  if (!point.isWeekly) {
    return dailyFormatter.format(startDate);
  }

  const endDate = parseChartDate(point.periodEnd);
  if (!endDate) {
    return dailyFormatter.format(startDate);
  }

  return `${dailyFormatter.format(startDate)} - ${dailyFormatter.format(endDate)}`;
}

function resolveChartPointFromEvent(
  event: ChartMouseEvent,
  chartData: ChartTooltipPoint[]
): ChartTooltipPoint | undefined {
  const payloadPoint = event.activePayload?.[0]?.payload;
  if (payloadPoint) {
    return payloadPoint;
  }

  if (event.isTooltipActive === false) {
    return undefined;
  }

  const activeIndex = event.activeTooltipIndex ?? event.activeIndex;
  const numericIndex =
    typeof activeIndex === 'number'
      ? activeIndex
      : typeof activeIndex === 'string'
        ? Number(activeIndex)
        : Number.NaN;

  if (!Number.isInteger(numericIndex) || numericIndex < 0) {
    return undefined;
  }

  return chartData[numericIndex];
}

export function useSectionContentChart(props: UseSectionContentChartProps) {
  const sc = props.sectionContent;
  const chartFixedHeightPx = sc.isMobile ? 200 : 280;
  const isXAxisReversed = shouldReverseCashFlowXAxis(sc.isRTL);

  const tooltipRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const profitValueRef = useRef<HTMLSpanElement>(null);
  const chartTouchAreaRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef(0);
  const tooltipShowTokenRef = useRef(0);
  const [isActiveDotVisible, setIsActiveDotVisible] = useState(false);

  const hideTooltip = useCallback(() => {
    tooltipShowTokenRef.current += 1;
    cancelAnimationFrame(rafIdRef.current);
    setIsActiveDotVisible(false);
    if (tooltipRef.current) {
      tooltipRef.current.style.opacity = '0';
    }
  }, []);

  const showTooltipForPoint = useCallback(
    (point: ChartTooltipPoint) => {
      cancelAnimationFrame(rafIdRef.current);
      const showToken = tooltipShowTokenRef.current + 1;
      tooltipShowTokenRef.current = showToken;
      setIsActiveDotVisible(true);
      rafIdRef.current = requestAnimationFrame(() => {
        if (tooltipShowTokenRef.current !== showToken) {
          return;
        }

        const el = tooltipRef.current;
        if (!el) return;

        if (labelRef.current) {
          labelRef.current.textContent = formatTooltipPointLabel(
            point,
            sc.tooltipDailyDateFormatter,
            sc.tooltipMonthlyDateFormatter
          );
        }

        if (profitValueRef.current) {
          profitValueRef.current.textContent = formatCurrency(
            point.profit ?? 0
          );
        }

        const { x, y } = sc.mousePosition.current;
        el.style.left = `${x}px`;
        el.style.top = `${y - 72}px`;
        el.style.transform = 'translateX(-50%)';
        el.style.opacity = '1';
      });
    },
    [sc.mousePosition, sc.tooltipDailyDateFormatter, sc.tooltipMonthlyDateFormatter]
  );

  const showTouchTooltip = useCallback(
    (clientX: number, clientY: number) => {
      sc.mousePosition.current = { x: clientX, y: clientY };

      const chartEl = chartTouchAreaRef.current;
      if (!chartEl || sc.chartData.length === 0) {
        hideTooltip();

        return;
      }

      const rect = chartEl.getBoundingClientRect();
      if (rect.width <= 0) {
        hideTooltip();

        return;
      }

      const ratio = Math.min(
        1,
        Math.max(0, (clientX - rect.left) / rect.width)
      );
      const visualIndex = Math.round(ratio * (sc.chartData.length - 1));
      const dataIndex = getCashFlowDataIndexFromVisualIndex(
        visualIndex,
        sc.chartData.length,
        isXAxisReversed
      );
      const item = sc.chartData[dataIndex];
      if (!item) {
        hideTooltip();

        return;
      }

      showTooltipForPoint(item);
    },
    [hideTooltip, isXAxisReversed, sc.chartData, sc.mousePosition, showTooltipForPoint]
  );

  const updateTooltipFromChartEvent = useCallback(
    (event: ChartMouseEvent) => {
      const point = resolveChartPointFromEvent(event, sc.chartData);
      if (point) {
        showTooltipForPoint(point);

        return;
      }

      hideTooltip();
    },
    [hideTooltip, sc.chartData, showTooltipForPoint]
  );

  const handleChartMouseMove = useCallback(
    (event: ChartMouseEvent) => {
      if (!sc.shouldHandleMouseTooltipMove()) {
        hideTooltip();

        return;
      }

      updateTooltipFromChartEvent(event);
    },
    [hideTooltip, sc, updateTooltipFromChartEvent]
  );

  const onFigurePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      sc.handleFigurePointerDown(event);
      if (event.pointerType === 'touch') {
        showTouchTooltip(event.clientX, event.clientY);
      }
    },
    [sc, showTouchTooltip]
  );

  const onFigurePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      sc.handleFigurePointerMove(event);
      if (event.pointerType === 'touch') {
        showTouchTooltip(event.clientX, event.clientY);
      }
    },
    [sc, showTouchTooltip]
  );

  const onFigurePointerUp = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      sc.handleFigurePointerEnd(event);
      if (event.pointerType === 'touch') {
        hideTooltip();
      }
    },
    [hideTooltip, sc]
  );

  const onFigurePointerLeave = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse') {
        hideTooltip();
      }
    },
    [hideTooltip]
  );

  const onFigureTouchStart = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      sc.handleFigureTouchStart(event);
      const touch = event.touches[0];
      if (touch) {
        showTouchTooltip(touch.clientX, touch.clientY);
      }
    },
    [sc, showTouchTooltip]
  );

  const onFigureTouchMove = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      sc.handleFigureTouchMove(event);
      const touch = event.touches[0];
      if (touch) {
        showTouchTooltip(touch.clientX, touch.clientY);
      }
    },
    [sc, showTouchTooltip]
  );

  const onFigureTouchEnd = useCallback(() => {
    sc.handleFigureTouchEnd();
    hideTooltip();
  }, [hideTooltip, sc]);

  const formatXAxisTick = useCallback(
    (value: string) => {
      const row = sc.chartData.find((d) => d.originalDate === value);

      return row?.label ?? '';
    },
    [sc.chartData]
  );

  const formatYAxisTick = useCallback(
    (value: number | string) => sc.formatCompactCurrency(Number(value)),
    [sc.formatCompactCurrency]
  );

  const yAxisLabels = useMemo(() => {
    return buildCashFlowYAxisLabels(
      sc.yAxisDomain,
      sc.yAxisTicks,
      chartFixedHeightPx
    ).map((item) => ({
      ...item,
      label: formatYAxisTick(item.value)
    }));
  }, [
    chartFixedHeightPx,
    formatYAxisTick,
    sc.yAxisDomain,
    sc.yAxisTicks
  ]);

  const xAxisPadding = useMemo(
    () => getCashFlowXAxisPadding(sc.isMobile),
    [sc.isMobile]
  );

  return {
    chartFixedHeightPx,
    isXAxisReversed,
    isActiveDotVisible,
    yAxisLabels,
    xAxisPadding,
    formatXAxisTick,
    hideTooltip,
    handleChartMouseMove,
    onFigurePointerDown,
    onFigurePointerMove,
    onFigurePointerUp,
    onFigurePointerLeave,
    onFigureTouchStart,
    onFigureTouchMove,
    onFigureTouchEnd,
    tooltipRef,
    labelRef,
    profitValueRef,
    chartTouchAreaRef
  };
}
