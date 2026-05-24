import { useEffect, useMemo, useState } from 'react';
import {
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
import { formatCurrency } from '@/utils/common/currency';

type SalesStatsCard = Pick<StatCardProps, 'title' | 'value' | 'icon'>;

interface SalesCardDefinition {
  titleKey: string;
  icon: typeof CoinsIcon;
  getValue: (stats: SalesStatsResponse) => string;
}

const SALES_STATS_TICK_MS = 60_000;

const CARD_DEFINITIONS: SalesCardDefinition[] = [
  {
    titleKey: 'sales.stats.totalSales.title',
    icon: CoinsIcon,
    getValue: (stats) => formatCurrency(stats.totalSales)
  },
  {
    titleKey: 'sales.stats.totalPayments.title',
    icon: ReceiptIcon,
    getValue: (stats) => String(stats.totalPayments)
  },
  {
    titleKey: 'sales.stats.totalUnpaid.title',
    icon: WarningCircleIcon,
    getValue: (stats) => formatCurrency(stats.totalUnpaid)
  }
];

function buildSalesStatsCards(
  stats: SalesStatsResponse,
  t: (key: string) => string
): SalesStatsCard[] {
  return CARD_DEFINITIONS.map((definition) => ({
    title: t(definition.titleKey),
    value: definition.getValue(stats),
    icon: definition.icon
  }));
}

export function useSalesStatsSection() {
  const { t } = useTranslation();
  const [queryParams, setQueryParams] = useState(getSalesStatsQueryParams);

  useEffect(() => {
    const tick = () => {
      const next = getSalesStatsQueryParams();
      setQueryParams((current) =>
        current.referenceTimestamp === next.referenceTimestamp &&
        current.timezoneOffsetMinutes === next.timezoneOffsetMinutes
          ? current
          : next
      );
    };
    const id = window.setInterval(tick, SALES_STATS_TICK_MS);

    return () => window.clearInterval(id);
  }, []);

  const salesQuery = salesStatsHooks.useGetSalesStats(queryParams);

  const cards = useMemo(() => {
    if (!salesQuery.data) {
      return [] as SalesStatsCard[];
    }

    return buildSalesStatsCards(salesQuery.data, t);
  }, [salesQuery.data, t]);

  return {
    cards,
    isLoading: salesQuery.isPending
  };
}
