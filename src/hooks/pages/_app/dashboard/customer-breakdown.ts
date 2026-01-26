import { useMemo } from 'react';

import type {
  CustomerBreakdownChartDatum,
  CustomerBreakdownItem
} from '@/@types/pages/_app/dashboard';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import type { ChartConfig } from '@/components/ui/chart';
import {
  CUSTOMER_BREAKDOWN_DEFAULT_COUNTS,
  CUSTOMER_BREAKDOWN_META,
  CUSTOMER_BREAKDOWN_ORDER
} from '@/constants/pages/_app/dashboard';

export type CustomerBreakdownHook = ReturnType<typeof useCustomerBreakdown>;

const NUMBER_FORMATTER = new Intl.NumberFormat('en');

function createItems(t: TFunction): ReadonlyArray<CustomerBreakdownItem> {
  return CUSTOMER_BREAKDOWN_ORDER.map((status) => {
    const meta = CUSTOMER_BREAKDOWN_META[status];
    const value = CUSTOMER_BREAKDOWN_DEFAULT_COUNTS[status];
    const formattedValue = NUMBER_FORMATTER.format(value);
    return {
      key: status,
      label: t(meta.labelKey as never),
      shortLabel: t(meta.shortLabelKey as never),
      color: meta.color,
      value,
      formattedValue
    };
  });
}

function createChartData(
  totalLabel: string
): ReadonlyArray<CustomerBreakdownChartDatum> {
  const row: CustomerBreakdownChartDatum = CUSTOMER_BREAKDOWN_ORDER.reduce(
    (accumulator, status) => {
      const nextAccumulator = accumulator;
      const value = CUSTOMER_BREAKDOWN_DEFAULT_COUNTS[status];
      nextAccumulator[status] = value;
      return nextAccumulator;
    },
    {
      label: totalLabel,
      new: 0,
      returning: 0,
      underTreatment: 0,
      completed: 0
    }
  );

  return [row];
}

function createChartConfig(t: TFunction): ChartConfig {
  return CUSTOMER_BREAKDOWN_ORDER.reduce<ChartConfig>((accumulator, status) => {
    const meta = CUSTOMER_BREAKDOWN_META[status];
    const key = status as string;
    const nextAccumulator = accumulator;
    nextAccumulator[key] = {
      label: t(meta.labelKey as never),
      color: meta.color
    };
    return nextAccumulator;
  }, {});
}

function computeTotal(items: ReadonlyArray<CustomerBreakdownItem>): number {
  return items.reduce((sum, item) => sum + item.value, 0);
}

export function useCustomerBreakdown() {
  const { t, i18n } = useTranslation();
  const totalLabel = t('dashboard.customerBreakdown.totalLabel');

  const items = useMemo<ReadonlyArray<CustomerBreakdownItem>>(
    () => createItems(t),
    [t, i18n.language]
  );

  const total = useMemo(() => computeTotal(items), [items]);

  const chartData = useMemo<ReadonlyArray<CustomerBreakdownChartDatum>>(
    () => createChartData(totalLabel),
    [totalLabel]
  );

  const chartConfig = useMemo<ChartConfig>(
    () => createChartConfig(t),
    [t, i18n.language]
  );

  const totalFormatted = useMemo(() => NUMBER_FORMATTER.format(total), [total]);

  return {
    items,
    total,
    totalFormatted,
    chartData,
    chartConfig
  };
}
