import type { SalesStatsResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { mapConvexSalesStatsToResponse } from '@/lib/convex/dashboard-mappers';
import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@/lib/convex/convex-react-bindings';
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

function mapStatsToCards(
  stats: SalesStatsResponse | undefined,
  t: (key: string) => string
): Array<SalesStatsCard> {
  const s = stats ?? {
    totalSales: '0',
    totalPayments: 0,
    totalUnpaid: '0',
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
  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    Date.now()
  );
  const timezoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setReferenceTimestamp(Date.now());
    }, 60_000);

    return () => window.clearInterval(id);
  }, []);

  const salesRaw = useQuery(convexApi.dashboard.getSalesStats, {
    referenceTimestamp,
    timezoneOffsetMinutes
  });
  const salesStatsData =
    salesRaw !== undefined
      ? mapConvexSalesStatsToResponse(salesRaw)
      : undefined;

  const cards = mapStatsToCards(
    salesStatsData as SalesStatsResponse | undefined,
    t
  );

  return {
    cards,
    isLoading: salesRaw === undefined
  };
}
