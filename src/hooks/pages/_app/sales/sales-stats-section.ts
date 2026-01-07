import {
  ChartLineUpIcon,
  CurrencyCircleDollarIcon,
  PercentIcon,
  ShoppingCartIcon
} from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { salesStatsQueryOptions } from '@/api/dashboard';
import type { SalesStatsResponse } from '@/api/dashboard/types';

import type { SalesStatCardProps } from '@/components/pages/_app/sales/sales-stats-section/sales-stat-card';

function formatCurrency(amountInAgorot: number): string {
  const amount = amountInAgorot / 100;
  return `₪${amount.toLocaleString('en-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatChange(
  change: number,
  isCurrency: boolean
): { value: string; type: 'increase' | 'decrease' } {
  const type = change >= 0 ? 'increase' : 'decrease';
  const prefix = change >= 0 ? '+' : '';

  if (isCurrency) {
    return {
      value: `${prefix}${formatCurrency(change)}`,
      type
    };
  }

  return {
    value: `${prefix}${change}`,
    type
  };
}

function mapStatsToCards(
  stats: SalesStatsResponse,
  t: (key: string) => string
): Array<SalesStatCardProps> {
  return [
    {
      title: t('sales.stats.revenue.title'),
      value: formatCurrency(stats.revenue.current),
      icon: ChartLineUpIcon,
      change: formatChange(stats.revenue.change, true)
    },
    {
      title: t('sales.stats.profit.title'),
      value: formatCurrency(stats.profit.current),
      icon: PercentIcon,
      change: formatChange(stats.profit.change, true)
    },
    {
      title: t('sales.stats.transactions.title'),
      value: stats.transactions.current.toString(),
      icon: ShoppingCartIcon,
      change: formatChange(stats.transactions.change, false)
    },
    {
      title: t('sales.stats.averageOrder.title'),
      value: formatCurrency(stats.averageOrderValue.current),
      icon: CurrencyCircleDollarIcon,
      change: formatChange(stats.averageOrderValue.change, true)
    }
  ];
}

export function useSalesStatsSection() {
  const { t } = useTranslation();
  const { data: stats } = useSuspenseQuery(salesStatsQueryOptions());

  const cards = mapStatsToCards(stats, t);

  return {
    cards
  };
}
