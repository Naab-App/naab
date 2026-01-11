import {
  CurrencyCircleDollarIcon,
  ReceiptIcon,
  WarningCircleIcon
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

function mapStatsToCards(
  stats: SalesStatsResponse,
  t: (key: string) => string
): Array<SalesStatCardProps> {
  return [
    {
      title: t('sales.stats.totalSales.title'),
      value: formatCurrency(stats.totalSales),
      icon: CurrencyCircleDollarIcon
    },
    {
      title: t('sales.stats.totalPayments.title'),
      value: stats.totalPayments.toString(),
      icon: ReceiptIcon
    },
    {
      title: t('sales.stats.totalUnpaid.title'),
      value: formatCurrency(stats.totalUnpaid),
      icon: WarningCircleIcon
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
