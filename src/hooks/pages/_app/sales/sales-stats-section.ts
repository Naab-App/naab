import {
  CoinsIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import type { SalesStatsResponse } from '@/api/dashboard/types';
import type { StatCardProps } from '@/components/common';
import { formatCurrency } from '@/utils/common';

function mapStatsToCards(
  stats: SalesStatsResponse,
  t: (key: string) => string
): Array<StatCardProps> {
  return [
    {
      title: t('sales.stats.totalSales.title'),
      value: formatCurrency(stats.totalSales),
      icon: CoinsIcon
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
  const salesStatsQuery = useSuspenseQuery(
    api.dashboard.queryOptions.salesStats()
  );

  const cards = mapStatsToCards(salesStatsQuery.data as SalesStatsResponse, t);

  return {
    cards
  };
}
