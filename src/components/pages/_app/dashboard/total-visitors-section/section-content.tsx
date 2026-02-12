import { useMemo, useRef } from 'react';

import { ChartLineIcon } from '@phosphor-icons/react';
import { keepPreviousData } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { TooltipProps } from 'recharts';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { api } from '@/api';
import type { CashFlowPeriod } from '@/api/dashboard/types';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { CardContent } from '@/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  CursorFollowingChartTooltip
} from '@/components/ui/chart';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useBreakpoint } from '@/hooks/common';
import { useDirection } from '@/hooks/common/use-direction';

interface SectionContentProps {
  period: CashFlowPeriod;
}

const PROFIT_GRADIENT_ID = 'profitGradient';
const EXPENSE_GRADIENT_ID = 'expenseGradient';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 }
};

const SPINNER_ANIMATION = {
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.85 },
  transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const }
};

export function SectionContent(props: SectionContentProps) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = props.period;
  const mousePosition = useRef({ x: 0, y: 0 });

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

  const currencyFormat = useMemo(
    () => ({
      style: 'currency' as const,
      currency: 'ILS',
      maximumFractionDigits: 0
    }),
    []
  );

  const formatCompactCurrency = useMemo(() => {
    const isArabic = i18n.language === 'ar';
    const compactFormatter = new Intl.NumberFormat('en', {
      notation: 'compact',
      maximumFractionDigits: 1
    });

    return (value: number) => {
      if (value === 0) return isArabic ? '₪0' : '₪0';
      const parts = compactFormatter.formatToParts(value);
      const numberPart = parts
        .filter((p) => p.type !== 'compact')
        .map((p) => p.value)
        .join('');
      const compactPart =
        parts.find((p) => p.type === 'compact')?.value.toLowerCase() ?? '';
      return `₪${numberPart}${compactPart}`;
    };
  }, [i18n.language]);

  const dailyDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        day: 'numeric',
        numberingSystem: i18n.language === 'ar' ? 'arab' : undefined
      }),
    [i18n.language]
  );

  const monthlyDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        year: 'numeric',
        numberingSystem: i18n.language === 'ar' ? 'arab' : undefined
      }),
    [i18n.language]
  );

  const tooltipDailyDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'long',
        day: 'numeric',
        numberingSystem: i18n.language === 'ar' ? 'arab' : undefined
      }),
    [i18n.language]
  );

  const tooltipMonthlyDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'long',
        year: 'numeric',
        numberingSystem: i18n.language === 'ar' ? 'arab' : undefined
      }),
    [i18n.language]
  );

  const chartData = useMemo(() => {
    if (!cashFlowData?.data) return [];
    const isMonthlyPeriod = period === 'monthly';
    const formatter = isMonthlyPeriod
      ? monthlyDateFormatter
      : dailyDateFormatter;
    const data = cashFlowData.data.map((item) => {
      let formattedLabel = item.label;
      try {
        const date = new Date(`${item.periodStart}T00:00:00`);
        formattedLabel = formatter.format(date);
      } catch {
        void 0;
      }
      return {
        label: formattedLabel,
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
    return chartData.every((d) => d.profit === 0 && d.expense === 0);
  }, [chartData]);

  const yAxisDomain = useMemo((): [number, number] => {
    if (chartData.length === 0 || isAllZeros) return [0, 400];
    const maxProfit = Math.max(...chartData.map((d) => d.profit));
    const maxExpense = Math.max(...chartData.map((d) => d.expense));
    const maxValue = Math.max(maxProfit, maxExpense);
    return [0, maxValue > 0 ? maxValue : 400];
  }, [chartData, isAllZeros]);

  const yAxisTicks = useMemo(() => {
    if (isAllZeros) return [100, 200, 300, 400];
    return undefined;
  }, [isAllZeros]);

  if (isLoading) {
    return (
      <CardContent className="mt-2 md:mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[200px] md:h-[280px] items-center justify-center">
          <LoadingSpinner color="primary" size="xxs" removePadding />
          <span className="sr-only">{t('common.loading')}</span>
        </div>
      </CardContent>
    );
  }

  if (!cashFlowData?.data || chartData.length === 0) {
    const emptyMessageKey =
      period === 'weekly'
        ? 'dashboard.cashFlow.noDataWeekly'
        : 'dashboard.cashFlow.noDataMonthly';

    return (
      <CardContent className="mt-2 md:mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartLineIcon className="size-5 md:size-5" weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>{t('dashboard.cashFlow.noDataTitle')}</EmptyTitle>
            <EmptyDescription>{t(emptyMessageKey)}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    );
  }

  return (
    <CardContent className="relative mt-2 md:mt-4 flex w-full flex-col gap-4 p-0 ps-2 pe-2 2xl:pe-5">
      <div
        onMouseMove={(e) => {
          mousePosition.current = { x: e.clientX, y: e.clientY };
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) {
            mousePosition.current = { x: touch.clientX, y: touch.clientY };
          }
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) {
            mousePosition.current = { x: touch.clientX, y: touch.clientY };
          }
        }}
      >
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[200px] md:h-[280px] w-[104%] -mx-[21px] md:-mx-[33px]"
          dir="ltr"
        >
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{ left: 8, right: 8, top: 12, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id={PROFIT_GRADIENT_ID}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--color-profit)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-profit)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient
                id={EXPENSE_GRADIENT_ID}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--color-expense)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-expense)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }}
              interval="preserveStartEnd"
              reversed={isRTL}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={isMobile ? 4 : 8}
              tick={{
                fontSize: isMobile ? 9 : 11,
                fill: 'var(--text-tertiary)'
              }}
              tickFormatter={(value) => formatCompactCurrency(Number(value))}
              width={isMobile ? 55 : 70}
              orientation={isRTL ? 'right' : 'left'}
              domain={yAxisDomain}
              ticks={yAxisTicks}
            />
            <ChartTooltip
              cursor={false}
              content={(tooltipProps) => (
                <CursorFollowingChartTooltip
                  active={tooltipProps.active}
                  payload={
                    tooltipProps.payload as TooltipProps<
                      number,
                      string
                    >['payload']
                  }
                  label={tooltipProps.label as string}
                  coordinate={mousePosition.current}
                  config={chartConfig}
                  indicator="dot"
                  numberFormat={currencyFormat}
                  labelFormatter={(_, payload) => {
                    const originalDate = payload?.[0]?.payload?.originalDate;
                    const isMonthly = payload?.[0]?.payload?.isMonthly;
                    if (originalDate) {
                      const date = new Date(`${originalDate}T00:00:00`);
                      const formatter = isMonthly
                        ? tooltipMonthlyDateFormatter
                        : tooltipDailyDateFormatter;
                      return formatter.format(date);
                    }
                    return payload?.[0]?.payload?.label ?? '';
                  }}
                />
              )}
            />
            <Area
              dataKey="expense"
              type="monotone"
              stroke="var(--color-expense)"
              strokeWidth={2}
              fill={`url(#${EXPENSE_GRADIENT_ID})`}
              isAnimationActive={false}
            />
            <Area
              dataKey="profit"
              type="monotone"
              stroke="var(--color-profit)"
              strokeWidth={2}
              fill={`url(#${PROFIT_GRADIENT_ID})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>
      <AnimatePresence>
        {isRefetching && (
          <motion.div
            key="refetch-overlay"
            className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
          >
            <motion.div
              initial={SPINNER_ANIMATION.initial}
              animate={SPINNER_ANIMATION.animate}
              exit={SPINNER_ANIMATION.exit}
              transition={SPINNER_ANIMATION.transition}
            >
              <LoadingSpinner color="primary" size="xxs" removePadding />
            </motion.div>
            <span className="sr-only">{t('common.loading')}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </CardContent>
  );
}
