import {
  BankIcon,
  ChartLineUpIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { treasurySummaryQueryOptions } from '@/api/treasury';
import type { TreasurySummaryResponse } from '@/api/treasury/types';
import { formatCurrency } from '@/utils/common';

interface TreasuryStatCard {
  title: string;
  value: string;
  icon: typeof BankIcon;
}

function mapStatsToCards(
  stats: TreasurySummaryResponse,
  t: (key: string) => string
): Array<TreasuryStatCard> {
  return [
    {
      title: t('treasury.stats.totalRevenue'),
      value: formatCurrency(stats.totalRevenue),
      icon: ChartLineUpIcon
    },
    {
      title: t('treasury.stats.clinicRevenue'),
      value: formatCurrency(stats.clinicRevenue),
      icon: BankIcon
    },
    {
      title: t('treasury.stats.dentistPayouts'),
      value: formatCurrency(stats.dentistPayouts),
      icon: UsersIcon
    }
  ];
}

export function useTreasury() {
  const { t } = useTranslation();
  const { data: summary } = useSuspenseQuery(treasurySummaryQueryOptions());

  const cards = mapStatsToCards(summary, t);

  return {
    summary,
    cards
  };
}
