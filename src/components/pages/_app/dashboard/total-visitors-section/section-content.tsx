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

const WEEKLY_DATA: ChartDatum[] = [
  { label: 'Sat', visitors: 1840, returning: 860 },
  { label: 'Sun', visitors: 2125, returning: 910 },
  { label: 'Mon', visitors: 2450, returning: 1030 },
  { label: 'Tue', visitors: 2280, returning: 970 },
  { label: 'Wed', visitors: 2660, returning: 1120 },
  { label: 'Thu', visitors: 2975, returning: 1280 },
  { label: 'Fri', visitors: 3210, returning: 1395 }
];

const DAILY_LABEL_FORMATTER = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric'
});

const WEEK_NUMBER_FORMATTER = new Intl.NumberFormat('en');

const THIRTY_DAY_DATA = createDailySeries(30);
const QUARTERLY_DATA = createWeeklySeries(12);

const CHART_DATA_BY_RANGE: Record<VisitorsRange, ChartDatum[]> = {
  '7d': WEEKLY_DATA,
  '30d': THIRTY_DAY_DATA,
  '3m': QUARTERLY_DATA
};

const chartConfig: Record<MetricKey, { label: string; color: string }> = {
  visitors: {
    label: 'إجمالي الزوار',
    color: 'var(--primary)'
  },
  returning: {
    label: 'الزوار العائدون',
    color: 'var(--color-chart-2)'
  }
};

const FULL_NUMBER_FORMATTER = new Intl.NumberFormat('en', {
  maximumFractionDigits: 0
});

const COMPACT_NUMBER_FORMATTER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
});

type ChartTooltipProps = TooltipProps<number, string>;

function ChartTooltipContent({ active, payload, label }: ChartTooltipProps) {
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
                {FULL_NUMBER_FORMATTER.format(value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const metricKeys: MetricKey[] = ['visitors', 'returning'];

type ChartContentProps = {
  range: VisitorsRange;
};

export function SectionContent({ range }: ChartContentProps) {
  const chartData = CHART_DATA_BY_RANGE[range];
  const gradientIds = metricKeys.reduce<Record<MetricKey, string>>(
    (acc, key) => {
      acc[key] = `line-shadow-${key}`;
      return acc;
    },
    {} as Record<MetricKey, string>
  );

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
              COMPACT_NUMBER_FORMATTER.format(Number(value))
            }
          />
          <Tooltip
            cursor={{
              stroke: 'var(--border-default)',
              strokeDasharray: '4 4',
              strokeWidth: 1.5
            }}
            content={<ChartTooltipContent />}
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

function createDailySeries(days: number): ChartDatum[] {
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
      label: DAILY_LABEL_FORMATTER.format(date),
      visitors,
      returning
    };
  });
}

function createWeeklySeries(weeks: number): ChartDatum[] {
  return Array.from({ length: weeks }, (_, index) => {
    const visitors = Math.round(
      2050 + index * 60 + Math.sin(index / 1.4) * 140
    );
    const returning = Math.round(visitors * (0.38 + (index % 4) * 0.018));

    return {
      label: `Week ${WEEK_NUMBER_FORMATTER.format(index + 1)}`,
      visitors,
      returning
    };
  });
}
