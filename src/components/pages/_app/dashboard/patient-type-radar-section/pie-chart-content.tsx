import { useMemo } from 'react';

import { Label, Pie, PieChart, ResponsiveContainer } from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

interface PieChartContentProps {
  data: Array<{ title: string; count: number }>;
  appointmentsLabel: string;
}

const CHART_COLORS = [
  '#1e40af', // blue-800
  '#2563eb', // blue-600
  '#3b82f6', // blue-500
  '#60a5fa', // blue-400
  '#93c5fd', // blue-300
  '#bfdbfe', // blue-200
  '#1d4ed8', // blue-700
  '#0ea5e9' // sky-500 (blue family)
];

export default function PieChartContent(props: PieChartContentProps) {
  const chartData = useMemo(() => {
    return props.data.map((item, index) => ({
      name: item.title,
      value: item.count,
      fill: CHART_COLORS[index % CHART_COLORS.length]
    }));
  }, [props.data]);

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {
      value: {
        label: props.appointmentsLabel,
        color: 'var(--color-primary)'
      }
    };

    props.data.forEach((item, index) => {
      config[item.title] = {
        label: item.title,
        color: CHART_COLORS[index % CHART_COLORS.length]
      };
    });

    return config;
  }, [props.data, props.appointmentsLabel]);

  const totalCount = useMemo(() => {
    return props.data.reduce((acc, curr) => acc + curr.count, 0);
  }, [props.data]);

  return (
    <ChartContainer config={chartConfig} className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            innerRadius={60}
            outerRadius={100}
            strokeWidth={2}
            stroke="var(--color-background-base)"
            isAnimationActive={false}
          >
            <Label
              content={(labelProps) => {
                const viewBox = labelProps.viewBox as
                  | { cx?: number; cy?: number }
                  | undefined;
                if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={viewBox.cy}
                        className="fill-text-primary text-3xl font-bold"
                      >
                        {totalCount.toLocaleString()}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) + 24}
                        className="fill-text-tertiary text-sm"
                      >
                        {props.appointmentsLabel}
                      </tspan>
                    </text>
                  );
                }
                return null;
              }}
            />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
