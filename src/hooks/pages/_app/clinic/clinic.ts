import { api } from '@/api';
import type { TreasurySummaryResponse } from '@/api/treasury/types';
import {
  BankIcon,
  ChartLineUpIcon,
  ShoppingCartIcon,
  UsersIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { formatCurrency } from '@/utils/common';

interface ClinicStatCard {
  title: string;
  value: string;
  icon: typeof BankIcon;
  variant?: 'default' | 'success' | 'error';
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
    },
    {
      title: t('clinic.stats.totalExpenses'),
      value: formatCurrency(stats.totalExpenses),
      icon: ShoppingCartIcon,
      variant: 'error'
    },
    {
      title: t('clinic.stats.netClinicRevenue'),
      value: formatCurrency(Math.abs(stats.netClinicRevenue)),
      icon: WalletIcon,
      variant: stats.netClinicRevenue >= 0 ? 'success' : 'error'
    }
  ];
}

export function useClinic() {
  const { t } = useTranslation();
  const summaryQuery = useSuspenseQuery(
    api.treasury.queryOptions.summary()
  );

  const cards = mapStatsToCards(summaryQuery.data, t);

  return {
    summary: summaryQuery.data,
    cards
  };
}
