import type { CustomerBreakdownChartDatum } from '@/@types/pages/_app/dashboard';
import {
  Label,
  type LabelProps,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer
} from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import {
  CUSTOMER_BREAKDOWN_META,
  CUSTOMER_BREAKDOWN_ORDER
} from '@/constants/pages/_app/dashboard';

interface RadialChartContentProps {
  chartData: ReadonlyArray<CustomerBreakdownChartDatum>;
  chartConfig: ChartConfig;
  totalFormatted: string;
  totalLabel: string;
}

export default function RadialChartContent(props: RadialChartContentProps) {
  const data = [...props.chartData];

  const centerLabel = (labelProps: LabelProps) => {
    const viewBox = labelProps.viewBox;
    if (!viewBox || viewBox === null) {
      return null;
    }

    const cx = 'cx' in viewBox ? viewBox.cx : undefined;
    const cy = 'cy' in viewBox ? viewBox.cy : undefined;
    if (typeof cx !== 'number' || typeof cy !== 'number') {
      return null;
    }

    return (
      <text x={cx} y={cy} textAnchor="middle">
        <tspan
          x={cx}
          y={cy - 8}
          className="fill-text-primary text-2xl font-bold"
        >
          {props.totalFormatted}
        </tspan>
        <tspan x={cx} y={cy + 14} className="fill-text-secondary text-xs">
          {props.totalLabel}
        </tspan>
      </text>
    );
  };

  return (
    <ChartContainer
      config={props.chartConfig}
      className="mx-auto aspect-square w-full max-w-[260px] min-h-[220px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          data={data}
          innerRadius={80}
          outerRadius={130}
          startAngle={220}
          endAngle={-40}
        >
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <Label content={centerLabel} />
          </PolarRadiusAxis>
          {CUSTOMER_BREAKDOWN_ORDER.map((status) => (
            <RadialBar
              key={status}
              dataKey={status}
              stackId="a"
              cornerRadius={12}
              className="stroke-background-base stroke-6"
              fill={CUSTOMER_BREAKDOWN_META[status].color}
              isAnimationActive={false}
            />
          ))}
        </RadialBarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
