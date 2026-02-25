import type React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { Format } from '@number-flow/react';
import { keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ChartConfig } from '@/components/ui/chart';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import type { TotalVisitorsSectionState } from '@/hooks/pages/_app/dashboard/total-visitors-section';
import {
  getCurrencyCode,
  getCurrencySymbol,
  parseNumeric
} from '@/utils/common/currency';

export type SectionContentHook = ReturnType<typeof useSectionContent>;

interface UseSectionContentOptions {
  section: TotalVisitorsSectionState;
}

type DateFormatterOptions = Pick<
  Intl.DateTimeFormatOptions,
  'day' | 'month' | 'year'
>;

const ARABIC_LANGUAGE = 'ar';
const EMPTY_CHART_DOMAIN: [number, number] = [0, 400];
const EMPTY_CHART_TICKS = [100, 200, 300, 400];
const TOUCH_SCROLL_THRESHOLD = 10;

function createDateFormatter(
  language: string,
  options: DateFormatterOptions
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(language, {
    ...options,
    numberingSystem: language === ARABIC_LANGUAGE ? 'arab' : undefined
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

export function useSectionContent(options: UseSectionContentOptions) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = options.section.period;
  const mousePosition = useRef({ x: 0, y: 0 });
  const touchStartY = useRef(0);
  const [isTouchScrolling, setIsTouchScrolling] = useState(false);

  const handleFigureTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartY.current = touch.clientY;
      mousePosition.current = { x: touch.clientX, y: touch.clientY };
      setIsTouchScrolling(false);
    }
  }, []);

  const handleFigureTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      mousePosition.current = { x: touch.clientX, y: touch.clientY };
      if (
        Math.abs(touch.clientY - touchStartY.current) > TOUCH_SCROLL_THRESHOLD
      ) {
        setIsTouchScrolling(true);
      }
    }
  }, []);

  const handleFigureTouchEnd = useCallback(() => {
    setIsTouchScrolling(false);
  }, []);

  const {
    data: cashFlowData,
    isLoading,
    isFetching
  } = api.dashboard.hooks.useGetCashFlow(period, {
    placeholderData: keepPreviousData
  });

  const isRefetching = isFetching && !isLoading;

  const chartConfig: ChartConfig = useMemo(
    () => ({
      profit: {
        label: t('dashboard.cashFlow.metrics.income'),
        color: 'var(--primary)'
      },
      expense: {
        label: t('dashboard.cashFlow.metrics.expense'),
        color: 'var(--error)'
      }
    }),
    [t]
  );

  const currencySymbol = getCurrencySymbol();
  const currencyCode = getCurrencyCode();

  const currencyFormat: Format = useMemo(
    () => ({
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 0
    }),
    [currencyCode]
  );

  const formatCompactCurrency = useMemo(() => {
    const compactFormatter = new Intl.NumberFormat('en', {
      notation: 'compact',
      maximumFractionDigits: 1
    });

    return (value: number) => {
      if (value === 0) {
        return `${currencySymbol}0`;
      }
      const parts = compactFormatter.formatToParts(value);
      const numberPart = parts
        .filter((part) => part.type !== 'compact')
        .map((part) => part.value)
        .join('');
      const compactPart =
        parts.find((part) => part.type === 'compact')?.value.toLowerCase() ??
        '';

      return `${currencySymbol}${numberPart}${compactPart}`;
    };
  }, [currencySymbol]);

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
        profit: item.amount,
        expense: item.expense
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

  const isAllZeros = useMemo(() => {
    if (chartData.length === 0) return true;

    return chartData.every(
      (item) =>
        parseNumeric(item.profit) === 0 && parseNumeric(item.expense) === 0
    );
  }, [chartData]);

  const yAxisDomain = useMemo((): [number, number] => {
    if (chartData.length === 0 || isAllZeros) {
      return EMPTY_CHART_DOMAIN;
    }

    const maxValue = chartData.reduce((highest, item) => {
      return Math.max(
        highest,
        parseNumeric(item.profit),
        parseNumeric(item.expense)
      );
    }, 0);

    return [0, maxValue > 0 ? maxValue : EMPTY_CHART_DOMAIN[1]];
  }, [chartData, isAllZeros]);

  const yAxisTicks = useMemo(() => {
    if (isAllZeros) return EMPTY_CHART_TICKS;

    return undefined;
  }, [isAllZeros]);

  return {
    isLoading,
    isRefetching,
    isMobile,
    isRTL,
    period,
    mousePosition,
    isTouchScrolling,
    handleFigureTouchStart,
    handleFigureTouchMove,
    handleFigureTouchEnd,
    cashFlowData,
    chartConfig,
    currencyFormat,
    formatCompactCurrency,
    tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter,
    chartData,
    isAllZeros,
    yAxisDomain,
    yAxisTicks
  };
}
