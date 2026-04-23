import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import {
  getCashFlowReferenceTimestampMs,
  mapConvexCashFlowToResponse
} from '@/lib/convex/dashboard-mappers';
import type { CashFlowResponse } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { getCashFlowYAxisScale } from '@/components/pages/_app/dashboard/total-visitors-section/chart-axis';
import type { ChartConfig } from '@/components/ui/chart';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import type { TotalVisitorsSectionState } from '@/hooks/pages/_app/dashboard/total-visitors-section';
import { formatCompactCurrency, parseNumeric } from '@/utils/common/currency';

export type SectionContentHook = ReturnType<typeof useSectionContent>;

interface SectionContentPropsHook {
  section: TotalVisitorsSectionState;
}

type DateFormatterOptions = Pick<
  Intl.DateTimeFormatOptions,
  'day' | 'month' | 'year'
>;

const ARABIC_LANGUAGE = 'ar';
const TOUCH_SCROLL_THRESHOLD = 12;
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

function pickEvenlySpacedXAxisTickValues(
  items: Array<{ originalDate?: string }>,
  maxTicks: number
): string[] {
  const indices = pickEvenlySpacedIndices(items.length, maxTicks);

  return indices
    .map((i) => items[i]?.originalDate)
    .filter((value): value is string => Boolean(value));
}

function sortChronologicalTickValues(values: string[]): string[] {
  return [...values].sort((a, b) => a.localeCompare(b));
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

export function useSectionContent(props:SectionContentPropsHook) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = props.section.period;
  const mousePosition = useRef({ x: 0, y: 0 });
  const touchGestureStart = useRef({ x: 0, y: 0 });
  const [isTouchScrolling, setIsTouchScrolling] = useState(false);

  const handleFigurePointerDown = useCallback((e: React.PointerEvent) => {
    mousePosition.current = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'touch') {
      touchGestureStart.current = { x: e.clientX, y: e.clientY };
      setIsTouchScrolling(false);
    }
  }, []);

  const handleFigurePointerMove = useCallback((e: React.PointerEvent) => {
    mousePosition.current = { x: e.clientX, y: e.clientY };
    if (e.pointerType !== 'touch') {
      return;
    }

    const dx = e.clientX - touchGestureStart.current.x;
    const dy = e.clientY - touchGestureStart.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > TOUCH_SCROLL_THRESHOLD) {
      setIsTouchScrolling(true);
    }
  }, []);

  const handleFigurePointerEnd = useCallback(() => {
    setIsTouchScrolling(false);
  }, []);

  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getCashFlowReferenceTimestampMs()
  );

  useEffect(() => {
    const tick = () => {
      const next = getCashFlowReferenceTimestampMs();
      setReferenceTimestamp((previous) => (previous === next ? previous : next));
    };
    const id = window.setInterval(tick, 60_000);

    return () => window.clearInterval(id);
  }, []);

  const cashFlowRaw = useQuery(convexApi.dashboard.getCashFlow, {
    period,
    referenceTimestamp
  });
  const mappedCashFlow = useMemo(
    () =>
      cashFlowRaw !== undefined
        ? mapConvexCashFlowToResponse(cashFlowRaw)
        : undefined,
    [cashFlowRaw]
  );
  const previousCashFlowRef = useRef<CashFlowResponse | undefined>(undefined);
  useEffect(() => {
    if (mappedCashFlow) {
      previousCashFlowRef.current = mappedCashFlow;
    }
  }, [mappedCashFlow]);
  const cashFlowData = mappedCashFlow ?? previousCashFlowRef.current;
  const isLoading =
    cashFlowRaw === undefined && previousCashFlowRef.current === undefined;
  const isRefetching =
    cashFlowRaw === undefined && previousCashFlowRef.current !== undefined;

  const chartConfig: ChartConfig = useMemo(
    () => ({
      profit: {
        label: t('dashboard.cashFlow.metrics.income'),
        color: 'var(--primary)'
      }
    }),
    [t]
  );

  const dailyDateFormatter = useMemo(
    () =>
      createDateFormatter(i18n.language, { month: 'short', day: 'numeric' }),
    [i18n.language]
  );

  const monthlyDateFormatter = useMemo(
    () =>
      createDateFormatter(i18n.language, { month: 'short', year: 'numeric' }),
    [i18n.language]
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
    const isMonthlyPeriod = period === 'monthly';
    const formatter = isMonthlyPeriod
      ? monthlyDateFormatter
      : dailyDateFormatter;
    const data = cashFlowData.data.map((item) => {
      return {
        label: formatPeriodLabel(item.periodStart, item.label, formatter),
        originalDate: item.periodStart,
        isMonthly: isMonthlyPeriod,
        profit: item.amount
      };
    });

    return isRTL ? [...data].reverse() : data;
  }, [
    cashFlowData?.data,
    period,
    dailyDateFormatter,
    monthlyDateFormatter,
    isRTL
  ]);

  const yAxisScale = useMemo(() => {
    const maxValue = chartData.reduce((highest, item) => {
      return Math.max(highest, parseNumeric(item.profit));
    }, 0);

    return getCashFlowYAxisScale(maxValue);
  }, [chartData]);

  const yAxisDomain = yAxisScale.domain;
  const yAxisTicks = yAxisScale.ticks;

  const xAxisTicks = useMemo(() => {
    if (chartData.length === 0) return [];
    const cap = isMobile ? X_AXIS_MAX_TICKS_MOBILE : X_AXIS_MAX_TICKS_DESKTOP;
    const picked =
      chartData.length <= cap
        ? chartData
            .map((d) => d.originalDate)
            .filter((v): v is string => Boolean(v))
        : pickEvenlySpacedXAxisTickValues(chartData, cap);

    return sortChronologicalTickValues(picked);
  }, [chartData, isMobile]);

  return {
    isLoading,
    isRefetching,
    isMobile,
    isRTL,
    period,
    mousePosition,
    isTouchScrolling,
    handleFigurePointerDown,
    handleFigurePointerMove,
    handleFigurePointerEnd,
    cashFlowData,
    chartConfig,
    formatCompactCurrency,
    tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter,
    chartData,
    yAxisDomain,
    yAxisTicks,
    xAxisTicks
  };
}
