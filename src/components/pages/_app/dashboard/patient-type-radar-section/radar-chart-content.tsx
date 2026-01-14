import { useMemo } from 'react';

import { Pie, PieChart, type PieLabelRenderProps } from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { useDirection } from '@/hooks/common/use-direction';

const RADIAN = Math.PI / 180;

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
  const direction = useDirection();
  const isRTL = direction === 'rtl';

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

  const pieLabel = (labelProps: PieLabelRenderProps) => {
    const cx = labelProps.cx;
    const cy = labelProps.cy;
    const midAngle = labelProps.midAngle;
    const outerRadius = labelProps.outerRadius;
    if (
      typeof cx !== 'number' ||
      typeof cy !== 'number' ||
      typeof midAngle !== 'number' ||
      typeof outerRadius !== 'number'
    ) {
      return null;
    }

    const name = labelProps.name;
    const labelText = typeof name === 'string' ? name : '';
    if (labelText.length === 0) {
      return null;
    }

    const radius = outerRadius + 16;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        textAnchor={
          x > cx
            ? isRTL
              ? 'end'
              : 'start'
            : isRTL
              ? 'start'
              : 'end'
        }
        dominantBaseline="central"
        className="fill-text-secondary text-xs"
      >
        {labelText}
      </text>
    );
  };

  return (
    <ChartContainer config={chartConfig} className="h-full w-full" dir={direction}>
      <PieChart margin={{ top: 12, right: 32, bottom: 12, left: 32 }}>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie
          data={chartData}
          dataKey="count"
          nameKey="treatment"
          innerRadius="50%"
          outerRadius="72%"
          labelLine={{ stroke: 'hsl(var(--border))', strokeWidth: 1 }}
          label={pieLabel}
          isAnimationActive={false}
        />
      </PieChart>
    </ChartContainer>
  );
}
