import { useMemo } from 'react';

import { useTranslation } from 'react-i18next';

import { CHART_DAYS } from './constants';
import {
  BlockChart,
  type BlockChartDataPoint
} from '@/components/common/block-chart';
import { CardContent } from '@/components/ui/card';

type ChartDatum = {
  day: number;
  weekDay: number;
  label: string;
  visitors: number;
  returning: number;
};

type MetricKey = 'visitors' | 'returning';

type ChartConfig = Record<MetricKey, { label: string; color: string }>;

function generateMonthlyData(
  days: number,
  formatter: Intl.DateTimeFormat
): ChartDatum[] {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - days + 1);

  const weekdayLift = [0, 15, 25, 30, 28, 20, 5];

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);

    const weekday = date.getDay();
    const longTrend = (index / days) * 40;
    const midWave = Math.sin(index / 2.2) * 25;
    const fastWave = Math.cos(index / 0.8) * 15;
    const noise = ((index * 13 + 5) % 20) - 10;

    const campaignBoost =
      index % 25 === 8
        ? 55
        : index % 35 === 18
          ? 70
          : index % 20 === 4
            ? 40
            : 0;

    const baseVisitors = 70 + longTrend + midWave + fastWave + noise;

    const visitors = Math.round(
      Math.max(40, baseVisitors + weekdayLift[weekday] + campaignBoost)
    );

    const ratioWave = Math.sin(index / 4) * 0.12;
    const returningRatio = 0.38 + ratioWave + ((index * 7) % 15) / 100;

    const returning = Math.max(
      0,
      Math.min(Math.round(visitors * returningRatio), visitors - 10)
    );

    return {
      day: date.getDate(),
      weekDay: date.getDay(),
      label: formatter.format(date),
      visitors,
      returning
    };
  });
}

function convertToBlockChartData(
  data: ChartDatum[],
  config: ChartConfig
): BlockChartDataPoint[] {
  return data.map((datum) => ({
    label: datum.label,
    xAxisLabel: datum.label,
    segments: [
      {
        value: datum.returning,
        color: config.returning.color,
        label: config.returning.label
      },
      {
        value: datum.visitors - datum.returning,
        color: config.visitors.color,
        label: config.visitors.label
      }
    ],
    metadata: {
      weekDay: datum.weekDay,
      day: datum.day,
      visitors: datum.visitors,
      returning: datum.returning
    }
  }));
}

export function SectionContent() {
  const { t, i18n } = useTranslation();

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      returning: {
        label: t('dashboard.totalVisitors.metrics.returning' as never),
        color: 'var(--primary)'
      },
      visitors: {
        label: t('dashboard.totalVisitors.metrics.new' as never),
        color: 'var(--background-muted)'
      }
    }),
    [t]
  );

  const dailyLabelFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        day: 'numeric'
      }),
    [i18n.language]
  );

  const fullNumberFormatter = useMemo(
    () => new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }),
    [i18n.language]
  );

  const compactNumberFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        notation: 'compact',
        maximumFractionDigits: 1
      }),
    [i18n.language]
  );

  const rawData = useMemo(
    () => generateMonthlyData(CHART_DAYS, dailyLabelFormatter),
    [dailyLabelFormatter]
  );

  const chartData = useMemo(
    () => convertToBlockChartData(rawData, chartConfig),
    [rawData, chartConfig]
  );

  const showXAxisLabel = (dataPoint: BlockChartDataPoint) => {
    const weekDay = dataPoint.metadata?.weekDay as number | undefined;
    return weekDay === 0;
  };

  const renderTooltip = (dataPoint: BlockChartDataPoint) => {
    const visitors = dataPoint.metadata?.visitors as number;
    const returning = dataPoint.metadata?.returning as number;
    const newVisitors = visitors - returning;

    return (
      <>
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-background opacity-60">
          {dataPoint.label}
        </div>
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center justify-between gap-4 text-background">
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-sm"
                style={{ backgroundColor: chartConfig.returning.color }}
              />
              <span className="text-xs opacity-80">
                {chartConfig.returning.label}
              </span>
            </div>
            <span className="text-sm font-semibold tabular-nums">
              {fullNumberFormatter.format(returning)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-background">
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-sm"
                style={{ backgroundColor: chartConfig.visitors.color }}
              />
              <span className="text-xs opacity-80">
                {chartConfig.visitors.label}
              </span>
            </div>
            <span className="text-sm font-semibold tabular-nums">
              {fullNumberFormatter.format(newVisitors)}
            </span>
          </div>
          <div className="mt-1.5 border-t border-background/20 pt-1.5">
            <div className="flex items-center justify-between gap-4 text-background">
              <span className="text-xs font-medium opacity-70">Total</span>
              <span className="text-sm font-bold tabular-nums">
                {fullNumberFormatter.format(visitors)}
              </span>
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <CardContent className="mt-4 flex w-full flex-col gap-4 p-0">
      <BlockChart
        data={chartData}
        blockSize={22}
        gap={3}
        yAxisPosition="end"
        formatYAxisLabel={(value) => compactNumberFormatter.format(value)}
        showXAxisLabel={showXAxisLabel}
        renderTooltip={renderTooltip}
      />
    </CardContent>
  );
}
