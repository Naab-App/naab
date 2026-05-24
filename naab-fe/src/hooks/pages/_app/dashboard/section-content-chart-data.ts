import { useMemo } from 'react';
import {
  getCashFlowYAxisScale,
  pickCashFlowXAxisTickValues
} from '@/components/pages/_app/dashboard/total-visitors-section/chart-axis';
import type { CashFlowPeriod, CashFlowResponse } from '@/lib/convex/data/dashboard';
import { parseNumeric } from '@/utils/common/currency';

const ARABIC_LANGUAGE = 'ar';
const X_AXIS_MAX_TICKS_MOBILE = 5;
const X_AXIS_MAX_TICKS_DESKTOP = 6;

type DateFormatterOptions = Pick<
  Intl.DateTimeFormatOptions,
  'day' | 'month' | 'year'
>;

const CASH_FLOW_DATE_FORMATS = {
  axisDaily: { month: 'short', day: 'numeric' },
  axisMonthly: { month: 'short', year: 'numeric' },
  tooltipDaily: { month: 'long', day: 'numeric' },
  tooltipMonthly: { month: 'long', year: 'numeric' }
} as const satisfies Record<string, DateFormatterOptions>;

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

function createCashFlowDateFormatters(language: string) {
  return {
    axisDaily: createDateFormatter(language, CASH_FLOW_DATE_FORMATS.axisDaily),
    axisMonthly: createDateFormatter(
      language,
      CASH_FLOW_DATE_FORMATS.axisMonthly
    ),
    tooltipDaily: createDateFormatter(
      language,
      CASH_FLOW_DATE_FORMATS.tooltipDaily
    ),
    tooltipMonthly: createDateFormatter(
      language,
      CASH_FLOW_DATE_FORMATS.tooltipMonthly
    )
  };
}

export interface CashFlowChartDatum {
  label: string;
  originalDate: string;
  periodEnd: string;
  isWeekly: boolean;
  isMonthly: boolean;
  profit: number | string;
}

interface UseSectionContentChartDataOptions {
  cashFlowData: CashFlowResponse | undefined;
  period: CashFlowPeriod;
  language: string;
  isMobile: boolean;
}

export function useSectionContentChartData(
  options: UseSectionContentChartDataOptions
) {
  const dateFormatters = useMemo(
    () => createCashFlowDateFormatters(options.language),
    [options.language]
  );

  const chartData = useMemo((): CashFlowChartDatum[] => {
    if (!options.cashFlowData?.data) return [];

    const isWeeklyPeriod = options.period === 'weekly';
    const isMonthlyPeriod = options.period === 'monthly';
    const formatter = isMonthlyPeriod
      ? dateFormatters.axisMonthly
      : dateFormatters.axisDaily;

    return options.cashFlowData.data.map((item) => ({
      label: formatPeriodLabel(item.periodStart, item.label, formatter),
      originalDate: item.periodStart,
      periodEnd: item.periodEnd,
      isWeekly: isWeeklyPeriod,
      isMonthly: isMonthlyPeriod,
      profit: item.amount
    }));
  }, [dateFormatters, options.cashFlowData?.data, options.period]);

  const yAxisScale = useMemo(() => {
    const maxValue = chartData.reduce((highest, item) => {
      return Math.max(highest, parseNumeric(item.profit));
    }, 0);

    return getCashFlowYAxisScale(maxValue);
  }, [chartData]);

  const xAxisTicks = useMemo(() => {
    const maxTicks = options.isMobile
      ? X_AXIS_MAX_TICKS_MOBILE
      : X_AXIS_MAX_TICKS_DESKTOP;

    return pickCashFlowXAxisTickValues(chartData, maxTicks);
  }, [chartData, options.isMobile]);

  return {
    chartData,
    yAxisDomain: yAxisScale.domain,
    yAxisTicks: yAxisScale.ticks,
    xAxisTicks,
    tooltipDailyDateFormatter: dateFormatters.tooltipDaily,
    tooltipMonthlyDateFormatter: dateFormatters.tooltipMonthly
  };
}
