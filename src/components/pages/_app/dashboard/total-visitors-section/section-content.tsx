import { useMemo } from 'react';

import { dashboard } from '@/api/dashboard';
import type { CashFlowPeriod } from '@/api/dashboard/types';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { CardContent } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';

interface SectionContentProps {
  period: CashFlowPeriod;
}

interface SectionContentComponentProps {
  props: SectionContentProps;
}

const CHART_CONFIG: ChartConfig = {
  amount: {
    label: 'Amount',
    color: 'var(--primary)'
  }
};

const GRADIENT_ID = 'cashFlowGradient';

export function SectionContent(componentProps: SectionContentComponentProps) {
  const { t, i18n } = useTranslation();
  const period = componentProps.props.period;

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

  const chartData = useMemo(() => {
    if (!cashFlowData?.data) return [];
    return cashFlowData.data.map((item) => ({
      label: item.label,
      amount: item.amount
    }));
  }, [cashFlowData?.data]);

  if (isLoading) {
    return (
      <CardContent className="mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[280px] items-center justify-center text-sm text-text-tertiary">
          {t('common.loading' as never)}
        </div>
      </CardContent>
    );
  }

  if (!cashFlowData?.data || chartData.length === 0) {
    return (
      <CardContent className="mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[280px] items-center justify-center text-sm text-text-tertiary">
          {t('dashboard.cashFlow.noData' as never)}
        </div>
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-4 flex w-full flex-col gap-4 p-0 px-2">
      <ChartContainer config={CHART_CONFIG} className="aspect-auto h-[280px] w-full" dir="ltr">
        <AreaChart
          accessibilityLayer
          data={chartData}
          margin={{ left: 8, right: 8, top: 12, bottom: 0 }}
        >
          <defs>
            <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-amount)"
                stopOpacity={0.8}
              />
              <stop
                offset="95%"
                stopColor="var(--color-amount)"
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
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }}
            tickFormatter={(value) => compactCurrencyFormatter.format(value)}
            width={60}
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
            dataKey="amount"
            type="natural"
            stroke="var(--color-amount)"
            strokeWidth={2}
            fill={`url(#${GRADIENT_ID})`}
          />
        </AreaChart>
      </ChartContainer>
    </CardContent>
  );
}
