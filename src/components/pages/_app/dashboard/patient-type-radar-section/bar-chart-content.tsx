import { useMemo } from 'react';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

interface BarChartContentProps {
  data: Array<{ title: string; count: number }>;
  appointmentsLabel: string;
}

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)'
];

export default function BarChartContent(props: BarChartContentProps) {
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
        color: 'var(--chart-1)'
      }
    };

    // Add each treatment type to config for proper tooltip labels
    props.data.forEach((item, index) => {
      config[item.title] = {
        label: item.title,
        color: CHART_COLORS[index % CHART_COLORS.length]
      };
    });

    return config;
  }, [props.data, props.appointmentsLabel]);

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-full w-full">
      <BarChart
        accessibilityLayer
        data={chartData}
        layout="vertical"
        margin={{ left: -20 }}
      >
        <XAxis type="number" dataKey="value" hide />
        <YAxis
          dataKey="name"
          type="category"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => value.slice(0, 15)}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Bar dataKey="value" radius={5} />
      </BarChart>
    </ChartContainer>
  );
}
