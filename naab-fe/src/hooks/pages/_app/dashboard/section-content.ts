import type { PointerEvent, TouchEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CashFlowResponse,
  hooks as dashboardHooks,
  getCashFlowReferenceTimestampMs,
  mapConvexCashFlowToResponse
} from '@/lib/convex/data/dashboard';
import { useTranslation } from 'react-i18next';
import { getCashFlowYAxisScale } from '@/components/pages/_app/dashboard/total-visitors-section/chart-axis';
import {
  type TouchPoint,
  type TouchTooltipGestureState,
  getNextTouchTooltipGestureState
} from '@/components/pages/_app/dashboard/total-visitors-section/chart-touch-gesture';
import type { ChartConfig } from '@/components/ui/chart';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import type { TotalVisitorsSectionState } from '@/hooks/pages/_app/dashboard/total-visitors-section';
import { parseNumeric } from '@/utils/common/currency';

export type SectionContentHook = ReturnType<typeof useSectionContent>;

interface SectionContentPropsHook {
  section: TotalVisitorsSectionState;
}

type DateFormatterOptions = Pick<
  Intl.DateTimeFormatOptions,
  'day' | 'month' | 'year'
>;

const ARABIC_LANGUAGE = 'ar';
const IGNORE_EMULATED_MOUSE_MOVE_MS = 700;
const X_AXIS_MAX_TICKS_MOBILE = 5;
const X_AXIS_MAX_TICKS_DESKTOP = 6;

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

function createDateFormatter(
  language: string,
  options: DateFormatterOptions
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(language, {
    ...options,
    numberingSystem: language === ARABIC_LANGUAGE ? 'latn' : undefined
  });
}

function formatPeriodLabel(
  periodStart: string,
  fallbackLabel: string,
  formatter: Intl.DateTimeFormat
): string {
  const date = new Date(`${periodStart}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return fallbackLabel;
  }

  return formatter.format(date);
}

export function useSectionContent(props: SectionContentPropsHook) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = props.section.period;
  const mousePosition = useRef({ x: 0, y: 0 });
  const touchGestureStart = useRef({ x: 0, y: 0 });
  const touchGestureStateRef = useRef<TouchTooltipGestureState>('idle');
  const touchInteractionActiveRef = useRef(false);
  const ignoreMouseMoveUntilRef = useRef(0);

  const beginTouchInteraction = useCallback((point: TouchPoint) => {
    mousePosition.current = point;
    touchInteractionActiveRef.current = true;
    ignoreMouseMoveUntilRef.current =
      Date.now() + IGNORE_EMULATED_MOUSE_MOVE_MS;
    touchGestureStart.current = point;
    touchGestureStateRef.current = getNextTouchTooltipGestureState(
      'idle',
      point,
      point,
      { lockOnPress: true }
    );
  }, []);

  const endTouchInteraction = useCallback(() => {
    touchInteractionActiveRef.current = false;
    ignoreMouseMoveUntilRef.current =
      Date.now() + IGNORE_EMULATED_MOUSE_MOVE_MS;
    touchGestureStateRef.current = 'idle';
  }, []);

  const applyTouchMove = useCallback((point: TouchPoint) => {
    mousePosition.current = point;
    const nextState = getNextTouchTooltipGestureState(
      touchGestureStateRef.current,
      touchGestureStart.current,
      point
    );
    touchGestureStateRef.current = nextState;

    return nextState;
  }, []);

  const handleFigurePointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      mousePosition.current = { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'touch') {
        return;
      }

      beginTouchInteraction(mousePosition.current);
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    [beginTouchInteraction]
  );

  const handleFigureTouchStart = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const touch = e.touches[0];
      if (!touch) return;

      beginTouchInteraction({ x: touch.clientX, y: touch.clientY });
    },
    [beginTouchInteraction]
  );

  const handleFigurePointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') {
        mousePosition.current = { x: e.clientX, y: e.clientY };

        return;
      }

      if (applyTouchMove({ x: e.clientX, y: e.clientY }) === 'tooltipLocked') {
        e.preventDefault();
      }
    },
    [applyTouchMove]
  );

  const handleFigureTouchMove = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const touch = e.touches[0];
      if (!touch) return;

      if (
        applyTouchMove({ x: touch.clientX, y: touch.clientY }) ===
        'tooltipLocked'
      ) {
        e.preventDefault();
      }
    },
    [applyTouchMove]
  );

  const handleFigurePointerEnd = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') {
        return;
      }

      endTouchInteraction();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [endTouchInteraction]
  );

  const handleFigureTouchEnd = useCallback(() => {
    endTouchInteraction();
  }, [endTouchInteraction]);

  const shouldHandleMouseTooltipMove = useCallback(() => {
    if (
      !touchInteractionActiveRef.current &&
      Date.now() >= ignoreMouseMoveUntilRef.current
    ) {
      return true;
    }

    return touchGestureStateRef.current === 'tooltipLocked';
  }, []);

  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getCashFlowReferenceTimestampMs()
  );

  useEffect(() => {
    const tick = () => {
      const next = getCashFlowReferenceTimestampMs();
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    };
    const id = window.setInterval(tick, 60_000);

    return () => window.clearInterval(id);
  }, []);

  const cashFlowQuery = dashboardHooks.useGetDashboardCashFlow({
    period,
    referenceTimestamp
  });
  const previousCashFlowRef = useRef<CashFlowResponse | undefined>(undefined);
  const mappedCashFlow = useMemo(
    () =>
      cashFlowQuery.data !== undefined
        ? mapConvexCashFlowToResponse(cashFlowQuery.data)
        : undefined,
    [cashFlowQuery.data]
  );
  useEffect(() => {
    if (mappedCashFlow) {
      previousCashFlowRef.current = mappedCashFlow;
    }
  }, [mappedCashFlow]);
  const cashFlowData = mappedCashFlow ?? previousCashFlowRef.current;
  const isLoading =
    cashFlowQuery.isPending && previousCashFlowRef.current === undefined;
  const isRefetching =
    cashFlowQuery.isFetching && previousCashFlowRef.current !== undefined;

  const chartConfig: ChartConfig = useMemo(
    () => ({
      profit: {
        label: t('dashboard.cashFlow.metrics.income'),
        color: 'var(--primary)'
      }
    }),
    [t]
  );

  const axisDateFormatter = useMemo(
    () =>
      createDateFormatter(
        i18n.language,
        period === 'monthly'
          ? { month: 'short', year: 'numeric' }
          : { month: 'short', day: 'numeric' }
      ),
    [i18n.language, period]
  );

  const tooltipDailyDateFormatter = useMemo(
    () => createDateFormatter(i18n.language, { month: 'long', day: 'numeric' }),
    [i18n.language]
  );

  const tooltipMonthlyDateFormatter = useMemo(
    () =>
      createDateFormatter(i18n.language, { month: 'long', year: 'numeric' }),
    [i18n.language]
  );

  const chartData = useMemo(() => {
    if (!cashFlowData?.data) return [];

    const isWeeklyPeriod = period === 'weekly';
    const isMonthlyPeriod = period === 'monthly';

    return cashFlowData.data.map((item) => ({
      label: formatPeriodLabel(item.periodStart, item.label, axisDateFormatter),
      originalDate: item.periodStart,
      periodEnd: item.periodEnd,
      isWeekly: isWeeklyPeriod,
      isMonthly: isMonthlyPeriod,
      profit: item.amount
    }));
  }, [cashFlowData?.data, period, axisDateFormatter]);

  const { domain: yAxisDomain, ticks: yAxisTicks } = useMemo(() => {
    const maxValue = chartData.reduce(
      (highest, item) => Math.max(highest, parseNumeric(item.profit)),
      0
    );

    return getCashFlowYAxisScale(maxValue);
  }, [chartData]);

  const xAxisTicks = useMemo(() => {
    if (chartData.length === 0) return [];

    const cap = isMobile ? X_AXIS_MAX_TICKS_MOBILE : X_AXIS_MAX_TICKS_DESKTOP;
    if (chartData.length <= cap) {
      return chartData
        .map((d) => d.originalDate)
        .filter((value): value is string => !!value);
    }

    return pickEvenlySpacedIndices(chartData.length, cap)
      .map((i) => chartData[i]?.originalDate)
      .filter((value): value is string => !!value);
  }, [chartData, isMobile]);

  return {
    isLoading,
    isRefetching,
    isMobile,
    isRTL,
    mousePosition,
    handleFigurePointerDown,
    handleFigurePointerMove,
    handleFigureTouchStart,
    handleFigureTouchMove,
    handleFigurePointerEnd,
    handleFigureTouchEnd,
    shouldHandleMouseTooltipMove,
    chartConfig,
    tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter,
    chartData,
    yAxisDomain,
    yAxisTicks,
    xAxisTicks
  };
}
