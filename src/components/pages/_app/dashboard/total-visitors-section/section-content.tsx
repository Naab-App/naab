import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipProps,
  XAxis,
  YAxis
} from 'recharts';

import { type VisitorsRange } from './constants';
import { CardContent } from '@/components/ui/card';

type ChartDatum = {
  label: string;
  visitors: number;
  returning: number;
};

type MetricKey = Exclude<keyof ChartDatum, 'label'>;

type ChartTooltipProps = TooltipProps<number, string>;

type ChartConfig = Record<MetricKey, { label: string; color: string }>;

const metricKeys: MetricKey[] = ['visitors', 'returning'];

type ChartContentProps = {
  range: VisitorsRange;
};

function createWeeklyData(getLabel: (key: string) => string): ChartDatum[] {
  return [
    { label: getLabel('sat'), visitors: 1840, returning: 860 },
    { label: getLabel('sun'), visitors: 2125, returning: 910 },
    { label: getLabel('mon'), visitors: 2450, returning: 1030 },
    { label: getLabel('tue'), visitors: 2280, returning: 970 },
    { label: getLabel('wed'), visitors: 2660, returning: 1120 },
    { label: getLabel('thu'), visitors: 2975, returning: 1280 },
    { label: getLabel('fri'), visitors: 3210, returning: 1395 }
  ];
}

function createDailySeries(
  days: number,
  formatter: Intl.DateTimeFormat
): ChartDatum[] {
  const startDate = new Date('2024-09-15T00:00:00Z');

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(date.getDate() + index);

    const base = 1800 + index * 35;
    const wave = Math.sin(index / 2.5) * 90;
    const visitors = Math.round(base + wave);
    const returningRatio = 0.34 + (index % 5) * 0.012;
    const returning = Math.round(visitors * returningRatio);

    return {
      label: formatter.format(date),
      visitors,
      returning
    };
  });
}

function createWeeklySeries(
  weeks: number,
  labelForWeek: (index: number) => string
): ChartDatum[] {
  return Array.from({ length: weeks }, (_, index) => {
    const visitors = Math.round(
      2050 + index * 60 + Math.sin(index / 1.4) * 140
    );
    const returning = Math.round(visitors * (0.38 + (index % 4) * 0.018));

    return {
      label: labelForWeek(index),
      visitors,
      returning
    };
  });
}

export function SectionContent({ range }: ChartContentProps) {
  const { t, i18n } = useTranslation();

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      visitors: {
        label: t('dashboard.totalVisitors.metrics.visitors' as never),
        color: 'var(--primary)'
      },
      returning: {
        label: t('dashboard.totalVisitors.metrics.returning' as never),
        color: 'var(--color-chart-2)'
      }
    }),
    [t, i18n.language]
  );

  const dailyLabelFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        month: 'short',
        day: 'numeric'
      }),
    [i18n.language]
  );

  const weekNumberFormatter = useMemo(
    () => new Intl.NumberFormat(i18n.language),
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

  const weeklyData = useMemo(
    () =>
      createWeeklyData((key) =>
        t(`bigCalendar.weekDays.${key}` as never)
      ),
    [t, i18n.language]
  );

  const chartDataByRange = useMemo<Record<VisitorsRange, ChartDatum[]>>(() => {
    return {
      '7d': weeklyData,
      '30d': createDailySeries(30, dailyLabelFormatter),
      '3m': createWeeklySeries(12, (index) =>
        t('dashboard.totalVisitors.weekLabel' as never, {
          week: weekNumberFormatter.format(index + 1)
        })
      )
    };
  }, [dailyLabelFormatter, t, weekNumberFormatter, weeklyData]);

  const chartData = chartDataByRange[range];

  const gradientIds = metricKeys.reduce<Record<MetricKey, string>>(
    (acc, key) => {
      acc[key] = `line-shadow-${key}`;
      return acc;
    },
    {} as Record<MetricKey, string>
  );

  const TooltipContent = ({ active, payload, label }: ChartTooltipProps) => {
    if (!active || !payload?.length) {
      return null;
    }

    return (
      <div className="rounded-xl border border-border-default bg-background-base px-4 py-3 shadow-xl">
        <p className="text-text-secondary text-xs font-semibold uppercase tracking-[0.16em]">
          {label}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          {payload.map((item) => {
            const key = (item.dataKey ?? '') as MetricKey;
            const config = chartConfig[key];

            if (!config) {
              return null;
            }

            const value =
              typeof item.value === 'number'
                ? item.value
                : Number(item.value ?? 0);

            return (
              <div
                key={key}
                className="flex items-center justify-between gap-4 text-sm text-text-primary"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: item.color ?? config.color }}
                  />
                  <span>{config.label}</span>
                </div>
                <span className="font-semibold">
                  {fullNumberFormatter.format(value)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <CardContent className="h-80 mt-4 w-full p-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ left: 0, right: 8, top: 12 }}>
          <defs>
            {metricKeys.map((key) => (
              <linearGradient
                key={key}
                id={gradientIds[key]}
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor={chartConfig[key].color}
                  stopOpacity={key === 'visitors' ? 0.35 : 0.25}
                />
                <stop
                  offset="95%"
                  stopColor={chartConfig[key].color}
                  stopOpacity={0}
                />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            stroke="var(--border-subtle)"
            strokeDasharray="4 4"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={10}
            tick={{
              fill: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 600
            }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tick={{
              fill: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 600
            }}
            tickFormatter={(value) =>
              compactNumberFormatter.format(Number(value))
            }
          />
          <Tooltip
            cursor={{
              stroke: 'var(--border-default)',
              strokeDasharray: '4 4',
              strokeWidth: 1.5
            }}
            content={<TooltipContent />}
          />
          {metricKeys.map((key) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              stroke="none"
              fill={`url(#${gradientIds[key]})`}
              fillOpacity={1}
              isAnimationActive={false}
            />
          ))}
          {metricKeys.map((key) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={chartConfig[key].color}
              strokeWidth={key === 'visitors' ? 3 : 2}
              dot={false}
              activeDot={{
                r: key === 'visitors' ? 6 : 5,
                fill: 'var(--background-base)',
                stroke: chartConfig[key].color,
                strokeWidth: 3
              }}
              strokeDasharray={key === 'returning' ? '6 4' : undefined}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </CardContent>
  );
}
