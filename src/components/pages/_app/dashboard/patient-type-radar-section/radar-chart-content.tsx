import { useMemo } from 'react';

import { Pie, PieChart } from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)'
];

interface RadarChartContentProps {
  data: Array<{ title: string; count: number; fullMark: number }>;
  appointmentsLabel: string;
}

export default function RadarChartContent(props: RadarChartContentProps) {
  const chartData = useMemo(() => {
    return props.data.map((item, index) => ({
      treatment: item.title,
      count: item.count,
      fill: `var(--color-treatment-${index})`
    }));
  }, [props.data]);

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {
      count: {
        label: props.appointmentsLabel
      }
    };

    props.data.forEach((item, index) => {
      config[`treatment-${index}`] = {
        label: item.title,
        color: CHART_COLORS[index % CHART_COLORS.length]
      };
    });

    return config;
  }, [props.data, props.appointmentsLabel]);

  return (
    <ChartContainer config={chartConfig} className="h-full w-full">
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="treatment"
          innerRadius="50%"
          outerRadius="80%"
          isAnimationActive={false}
        />
      </PieChart>
    </ChartContainer>
  );
}
