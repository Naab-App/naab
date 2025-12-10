import { useMemo } from 'react';

import type {
  CustomerBreakdownChartDatum,
  CustomerBreakdownItem
} from '@/@types/pages/_app/dashboard';

import type { ChartConfig } from '@/components/ui/chart';
import {
  CUSTOMER_BREAKDOWN_DEFAULT_COUNTS,
  CUSTOMER_BREAKDOWN_META,
  CUSTOMER_BREAKDOWN_ORDER
} from '@/constants/pages/_app/dashboard';

export type CustomerBreakdownHook = ReturnType<typeof useCustomerBreakdown>;

const TOTAL_LABEL = 'اجمالي العملاء';

const NUMBER_FORMATTER = new Intl.NumberFormat('en');

function createItems(): ReadonlyArray<CustomerBreakdownItem> {
  return CUSTOMER_BREAKDOWN_ORDER.map((status) => {
    const meta = CUSTOMER_BREAKDOWN_META[status];
    const value = CUSTOMER_BREAKDOWN_DEFAULT_COUNTS[status];
    const formattedValue = NUMBER_FORMATTER.format(value);
    return {
      key: status,
      label: meta.label,
      shortLabel: meta.shortLabel,
      color: meta.color,
      value,
      formattedValue
    };
  });
}

function createChartData(): ReadonlyArray<CustomerBreakdownChartDatum> {
  const row: CustomerBreakdownChartDatum = CUSTOMER_BREAKDOWN_ORDER.reduce(
    (accumulator, status) => {
      const nextAccumulator = accumulator;
      const value = CUSTOMER_BREAKDOWN_DEFAULT_COUNTS[status];
      nextAccumulator[status] = value;
      return nextAccumulator;
    },
    {
      label: TOTAL_LABEL,
      new: 0,
      returning: 0,
      underTreatment: 0,
      completed: 0
    }
  );

  return [row];
}

function createChartConfig(): ChartConfig {
  return CUSTOMER_BREAKDOWN_ORDER.reduce<ChartConfig>((accumulator, status) => {
    const meta = CUSTOMER_BREAKDOWN_META[status];
    const key = status as string;
    const nextAccumulator = accumulator;
    nextAccumulator[key] = {
      label: meta.label,
      color: meta.color
    };
    return nextAccumulator;
  }, {});
}

function computeTotal(items: ReadonlyArray<CustomerBreakdownItem>): number {
  return items.reduce((sum, item) => sum + item.value, 0);
}

export function useCustomerBreakdown() {
  const items = useMemo<ReadonlyArray<CustomerBreakdownItem>>(
    () => createItems(),
    []
  );

  const total = useMemo(() => computeTotal(items), [items]);

  const chartData = useMemo<ReadonlyArray<CustomerBreakdownChartDatum>>(
    () => createChartData(),
    []
  );

  const chartConfig = useMemo<ChartConfig>(() => createChartConfig(), []);

  const totalFormatted = useMemo(() => NUMBER_FORMATTER.format(total), [total]);

  return {
    items,
    total,
    totalFormatted,
    chartData,
    chartConfig
  };
}
