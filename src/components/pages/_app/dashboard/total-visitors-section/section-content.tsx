import { useMemo } from 'react';

import { dashboard } from '@/api/dashboard';
import type { CashFlowPeriod } from '@/api/dashboard/types';
import { ChartLineIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { CardContent } from '@/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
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

const CHART_CONFIG: ChartConfig = {
  profit: {
    label: 'Profit',
    color: 'var(--primary)'
  },
  expense: {
    label: 'Expense',
    color: 'var(--error)'
  }
};

const PROFIT_GRADIENT_ID = 'profitGradient';
const EXPENSE_GRADIENT_ID = 'expenseGradient';

function generateMockExpenses(profitData: { label: string; profit: number }[]) {
  return profitData.map((item) => ({
    ...item,
    expense: Math.round(item.profit * (0.3 + Math.random() * 0.4))
  }));
}

export function SectionContent(props: SectionContentProps) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = props.period;

  const { data: cashFlowData, isLoading } = dashboard.useGetCashFlow(period);

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        style: 'currency',
        currency: 'ILS',
        maximumFractionDigits: 0
      }),
    [i18n.language]
  );

  const compactCurrencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        style: 'currency',
        currency: 'ILS',
        notation: 'compact',
        maximumFractionDigits: 1
      }),
    [i18n.language]
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        day: 'numeric'
      }),
    [i18n.language]
  );

  const chartData = useMemo(() => {
    if (!cashFlowData?.data) return [];
    const profitData = cashFlowData.data.map((item) => {
      const dateMatch = item.label.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      let formattedLabel = item.label;
      if (dateMatch) {
        try {
          const date = new Date(item.label);
          formattedLabel = dateFormatter.format(date);
        } catch {
          formattedLabel = item.label;
        }
      }
      return {
        label: formattedLabel,
        profit: item.amount
      };
    });
    const dataWithExpenses = generateMockExpenses(profitData);
    return isRTL ? [...dataWithExpenses].reverse() : dataWithExpenses;
  }, [cashFlowData?.data, dateFormatter, isRTL]);

  if (isLoading) {
    return (
      <CardContent className="mt-2 md:mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[200px] md:h-[280px] items-center justify-center text-sm md:text-sm text-text-tertiary">
          {t('common.loading' as never)}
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
        <Empty className="h-[200px] md:h-[280px] border-0">
          <EmptyHeader className="text-center">
            <EmptyMedia variant="icon" className="mx-auto mb-2">
              <ChartLineIcon className="size-5 md:size-5" weight="duotone" />
            </EmptyMedia>
            <EmptyTitle className="text-base md:text-base">
              {t('dashboard.cashFlow.noDataTitle')}
            </EmptyTitle>
            <EmptyDescription className="text-sm md:text-sm">
              {t(emptyMessageKey)}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-2 md:mt-4 flex w-full flex-col gap-4 p-0 px-0 md:px-2">
      <ChartContainer
        config={CHART_CONFIG}
        className="aspect-auto h-[200px] md:h-[280px] w-full"
        dir="ltr"
      >
        <AreaChart
          accessibilityLayer
          data={chartData}
          margin={{ left: 8, right: 8, top: 12, bottom: 0 }}
        >
          <defs>
            <linearGradient id={PROFIT_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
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
            <linearGradient id={EXPENSE_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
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
            tick={{ fontSize: isMobile ? 9 : 11, fill: 'var(--text-tertiary)' }}
            tickFormatter={(value) => compactCurrencyFormatter.format(value)}
            width={isMobile ? 45 : 60}
            orientation={isRTL ? 'right' : 'left'}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="dot"
                formatter={(value) => currencyFormatter.format(value as number)}
              />
            }
          />
          <Area
            dataKey="expense"
            type="natural"
            stroke="var(--color-expense)"
            strokeWidth={2}
            fill={`url(#${EXPENSE_GRADIENT_ID})`}
            isAnimationActive={false}
          />
          <Area
            dataKey="profit"
            type="natural"
            stroke="var(--color-profit)"
            strokeWidth={2}
            fill={`url(#${PROFIT_GRADIENT_ID})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
    </CardContent>
  );
}
