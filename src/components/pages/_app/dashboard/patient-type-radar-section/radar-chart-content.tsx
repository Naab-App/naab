import { useMemo } from 'react';

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart
} from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

interface RadarChartContentProps {
  data: Array<{ title: string; count: number; fullMark: number }>;
  appointmentsLabel: string;
}

export default function RadarChartContent(props: RadarChartContentProps) {
  const chartData = useMemo(() => {
    return props.data.map((item) => ({
      treatment: item.title,
      count: item.count,
      fullMark: item.fullMark
    }));
  }, [props.data]);

  const chartConfig = useMemo<ChartConfig>(() => {
    return {
      count: {
        label: props.appointmentsLabel,
        color: 'var(--chart-1)'
      }
    };
  }, [props.appointmentsLabel]);

  const maxValue = useMemo(() => {
    return props.data[0]?.fullMark ?? 100;
  }, [props.data]);

  return (
    <ChartContainer config={chartConfig} className="mx-auto aspect-square h-full max-h-80">
      <RadarChart data={chartData}>
        <PolarGrid className="fill-primary/10 stroke-border" />
        <PolarAngleAxis
          dataKey="treatment"
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          tickLine={false}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, maxValue]}
          tick={false}
          axisLine={false}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent nameKey="treatment" />}
        />
        <Radar
          dataKey="count"
          fill="var(--chart-1)"
          fillOpacity={0.5}
          stroke="var(--chart-1)"
          strokeWidth={2}
          dot={{
            r: 4,
            fill: 'var(--chart-1)',
            fillOpacity: 1
          }}
          activeDot={{
            r: 6,
            fill: 'var(--chart-1)',
            fillOpacity: 1
          }}
          isAnimationActive={false}
        />
      </RadarChart>
    </ChartContainer>
  );
}
