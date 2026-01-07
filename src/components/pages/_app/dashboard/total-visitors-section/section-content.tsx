import { useMemo } from 'react';

import { dashboard } from '@/api/dashboard';
import type { CashFlowPeriod } from '@/api/dashboard/types';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import { CardContent } from '@/components/ui/card';

interface SectionContentProps {
  period: CashFlowPeriod;
}

interface SectionContentComponentProps {
  props: SectionContentProps;
}

const CHART_COLORS = {
  line: 'var(--primary)',
  grid: 'var(--border-default)',
  text: 'var(--text-tertiary)'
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

  // Reverse data for RTL display (newest on the left)
  const rtlChartData = useMemo(() => {
    return [...chartData].reverse();
  }, [chartData]);

  if (isLoading) {
    return (
      <CardContent className="mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[200px] items-center justify-center text-sm text-text-tertiary">
          {t('common.loading' as never)}
        </div>
      </CardContent>
    );
  }

  if (!cashFlowData?.data || chartData.length === 0) {
    return (
      <CardContent className="mt-4 flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[200px] items-center justify-center text-sm text-text-tertiary">
          {t('dashboard.cashFlow.noData' as never)}
        </div>
      </CardContent>
    );
  }

  return (
    <CardContent className="mt-4 flex w-full flex-col gap-4 p-0">
      <div className="w-full px-2" style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={rtlChartData}
            margin={{ left: 12, right: 0, top: 12, bottom: 0 }}
          >
            <defs>
              <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--primary)"
                  stopOpacity={0.3}
                />
                <stop
                  offset="100%"
                  stopColor="var(--primary)"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke={CHART_COLORS.grid}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11, fill: CHART_COLORS.text }}
              interval="preserveStartEnd"
              reversed
            />
            <YAxis
              orientation="right"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11, fill: CHART_COLORS.text }}
              tickFormatter={(value) => compactCurrencyFormatter.format(value)}
              width={55}
            />
            <Tooltip
              content={(tooltipProps) => {
                if (
                  !tooltipProps.active ||
                  !tooltipProps.payload ||
                  tooltipProps.payload.length === 0
                ) {
                  return null;
                }
                const item = tooltipProps.payload[0];
                const value = item?.value as number;
                const label = tooltipProps.label;
                return (
                  <div className="rounded-lg border border-border-default bg-background-base px-3 py-2 shadow-lg">
                    <p className="mb-1 text-xs font-medium text-text-secondary">
                      {label}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full bg-primary" />
                      <span className="text-sm font-semibold text-text-primary">
                        {currencyFormatter.format(value)}
                      </span>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              dataKey="amount"
              type="monotone"
              stroke={CHART_COLORS.line}
              strokeWidth={2}
              fill={`url(#${GRADIENT_ID})`}
              dot={{ fill: CHART_COLORS.line, strokeWidth: 0, r: 3 }}
              activeDot={{ r: 5, strokeWidth: 0, fill: CHART_COLORS.line }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </CardContent>
  );
}
