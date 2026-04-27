import { useEffect, useState } from 'react';
import {
  type GetSalesStatsQueryParams,
  type SalesStatsResponse,
  hooks as salesStatsHooks
} from '@/lib/convex/data/sales-stats';
import { getSalesStatsQueryParams } from '@/lib/convex/data/sales-stats/queries';
import {
  CoinsIcon,
  ReceiptIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { StatCardProps } from '@/components/common/stat-card/stat-card';

type SalesStatsCard = Pick<StatCardProps, 'title' | 'icon'> & {
  value: number;
  format: 'currency' | 'integer';
};

const SALES_STATS_QUERY_PARAMS_REFRESH_INTERVAL_MS = 60_000;

function areSalesStatsQueryParamsEqual(
  a: GetSalesStatsQueryParams,
  b: GetSalesStatsQueryParams
): boolean {
  return (
    a.referenceTimestamp === b.referenceTimestamp &&
    a.timezoneOffsetMinutes === b.timezoneOffsetMinutes
  );
}

function mapStatsToCards(
  stats: SalesStatsResponse | undefined,
  t: (key: string) => string
): Array<SalesStatsCard> {
  const s = stats ?? {
    totalSales: 0,
    totalPayments: 0,
    totalUnpaid: 0,
    period: { start: '', end: '' }
  };

  return [
    {
      title: t('sales.stats.totalSales.title'),
      value: Number(s.totalSales) || 0,
      icon: CoinsIcon,
      format: 'currency'
    },
    {
      title: t('sales.stats.totalPayments.title'),
      value: Number(s.totalPayments) || 0,
      icon: ReceiptIcon,
      format: 'integer'
    },
    {
      title: t('sales.stats.totalUnpaid.title'),
      value: Number(s.totalUnpaid) || 0,
      icon: WarningCircleIcon,
      format: 'currency'
    }
  ];
}

export function useSalesStatsSection() {
  const { t } = useTranslation();
  const [queryParams, setQueryParams] = useState(getSalesStatsQueryParams);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQueryParams((current) => {
        const next = getSalesStatsQueryParams();

        return areSalesStatsQueryParamsEqual(current, next) ? current : next;
      });
    }, SALES_STATS_QUERY_PARAMS_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, []);

  const salesQuery = salesStatsHooks.useGetSalesStats(queryParams);
  const salesStatsData = salesQuery.data;

  const cards = mapStatsToCards(salesStatsData, t);

  return {
    cards,
    isLoading: salesQuery.isPending
  };
}
