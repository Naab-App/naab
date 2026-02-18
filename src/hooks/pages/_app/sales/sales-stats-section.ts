import { api } from '@/api';
import type { SalesStatsResponse } from '@/api/dashboard/types';
import {
  CoinsIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { StatCardProps } from '@/components/common/stat-card/stat-card';

type SalesStatsCard = Pick<StatCardProps, 'title' | 'icon'> & {
  value: number;
  format: 'currency' | 'integer';
};

function mapStatsToCards(
  stats: SalesStatsResponse,
  t: (key: string) => string
): Array<SalesStatsCard> {
  return [
    {
      title: t('sales.stats.totalSales.title'),
      value: Number(stats.totalSales) || 0,
      icon: CoinsIcon,
      format: 'currency'
    },
    {
      title: t('sales.stats.totalPayments.title'),
      value: Number(stats.totalPayments) || 0,
      icon: ReceiptIcon,
      format: 'integer'
    },
    {
      title: t('sales.stats.totalUnpaid.title'),
      value: Number(stats.totalUnpaid) || 0,
      icon: WarningCircleIcon,
      format: 'currency'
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
