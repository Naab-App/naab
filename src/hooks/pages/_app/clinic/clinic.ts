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

interface ClinicStatCard {
  title: string;
  value: string;
  icon: typeof BankIcon;
}

function mapStatsToCards(
  stats: TreasurySummaryResponse,
  t: (key: string) => string
): Array<ClinicStatCard> {
  return [
    {
      title: t('clinic.stats.totalRevenue'),
      value: formatCurrency(stats.totalRevenue),
      icon: ChartLineUpIcon
    },
    {
      title: t('clinic.stats.clinicRevenue'),
      value: formatCurrency(stats.clinicRevenue),
      icon: BankIcon
    },
    {
      title: t('clinic.stats.dentistPayouts'),
      value: formatCurrency(stats.dentistPayouts),
      icon: UsersIcon
    }
  ];
}

export function useClinic() {
  const { t } = useTranslation();
  const { data: summary } = useSuspenseQuery(treasurySummaryQueryOptions());

  const cards = mapStatsToCards(summary, t);

  return {
    summary,
    cards
  };
}
