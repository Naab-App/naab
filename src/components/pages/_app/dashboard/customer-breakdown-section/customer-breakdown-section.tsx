import { TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Label,
  type LabelProps,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer
} from 'recharts';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import {
  CUSTOMER_BREAKDOWN_META,
  CUSTOMER_BREAKDOWN_ORDER
} from '@/constants/pages/_app/dashboard';
import {
  type CustomerBreakdownHook,
  useCustomerBreakdown
} from '@/hooks/pages/_app/dashboard/customer-breakdown';

type CustomerBreakdownChartProps = {
  customerBreakdown: CustomerBreakdownHook;
};

type CustomerBreakdownChartComponentProps = {
  props: CustomerBreakdownChartProps;
};

export function CustomerBreakdownSection() {
  const { t } = useTranslation();
  const customerBreakdown = useCustomerBreakdown();
  const chartProps = { customerBreakdown };

  return (
    <Card className="p-5">
      <CardHeader className="gap-1 pb-0">
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-semibold">
            {t('dashboard.customerBreakdown.title')}
          </p>
          <p className="text-text-tertiary text-sm">
            {t('dashboard.customerBreakdown.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="mt-4 flex flex-col gap-y-4 p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {customerBreakdown.items.map((item) => (
            <div key={item.key} className="flex min-w-[90px] flex-col gap-y-1">
              <p
                className="text-sm font-semibold"
                style={{ color: item.color }}
              >
                {item.formattedValue}
              </p>
              <div className="flex items-center gap-x-1 text-xs text-text-tertiary">
                <span
                  className="h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.shortLabel}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="flex w-full items-center justify-center">
          <CustomerBreakdownChart props={chartProps} />
        </div>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-1 text-[13px] text-text-tertiary">
        <div className="flex items-center gap-1 text-text-primary text-sm font-medium">
          <span>{t('dashboard.customerBreakdown.growth')}</span>
          <TrendingUp className="size-4 text-success" />
        </div>
        <p>{t('dashboard.customerBreakdown.footer')}</p>
      </CardFooter>
    </Card>
  );
}

function CustomerBreakdownChart(props: CustomerBreakdownChartComponentProps) {
  const { t } = useTranslation();
  const chartProps = props.props;
  const breakdown = chartProps.customerBreakdown;
  const data = [...breakdown.chartData];
  const totalLabel = breakdown.totalFormatted;
  const config = breakdown.chartConfig;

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
          {totalLabel}
        </tspan>
        <tspan x={cx} y={cy + 14} className="fill-text-secondary text-xs">
          {t('dashboard.customerBreakdown.totalLabel')}
        </tspan>
      </text>
    );
  };

  return (
    <ChartContainer
      config={config}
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
            />
          ))}
        </RadialBarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
