import { useMemo } from 'react';
import { api } from '@/lib/app-data';
import type { TreasurySummaryResponse } from '@/lib/domain-types/treasury';
import {
  BankIcon,
  ChartLineUpIcon,
  ShoppingCartIcon,
  UsersIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface ClinicStatCard {
  title: string;
  value: string;
  icon: typeof BankIcon;
  variant?: 'default' | 'success' | 'error';
}

interface ClinicCardDefinition {
  titleKey: string;
  icon: typeof BankIcon;
  getRawValue: (summary: TreasurySummaryResponse) => string | number;
  getVariant?: (summary: TreasurySummaryResponse) => ClinicStatCard['variant'];
}

const CARD_DEFINITIONS: ClinicCardDefinition[] = [
  {
    titleKey: 'clinic.stats.totalRevenue',
    icon: ChartLineUpIcon,
    getRawValue: (summary) => summary.totalRevenue
  },
  {
    titleKey: 'clinic.stats.clinicRevenue',
    icon: BankIcon,
    getRawValue: (summary) => summary.clinicRevenue
  },
  {
    titleKey: 'clinic.stats.dentistPayouts',
    icon: UsersIcon,
    getRawValue: (summary) => summary.dentistPayouts
  },
  {
    titleKey: 'clinic.stats.totalExpenses',
    icon: ShoppingCartIcon,
    getRawValue: (summary) => summary.totalExpenses,
    getVariant: () => 'error'
  },
  {
    titleKey: 'clinic.stats.netClinicRevenue',
    icon: WalletIcon,
    getRawValue: (summary) => Math.abs(parseNumeric(summary.netClinicRevenue)),
    getVariant: (summary) =>
      parseNumeric(summary.netClinicRevenue) >= 0 ? 'success' : 'error'
  }
];

function buildClinicCards(
  summary: TreasurySummaryResponse,
  t: (key: string) => string
): ClinicStatCard[] {
  return CARD_DEFINITIONS.map((definition) => {
    return {
      title: t(definition.titleKey),
      value: formatCurrency(definition.getRawValue(summary)),
      icon: definition.icon,
      variant: definition.getVariant?.(summary)
    };
  });
}

export function useClinic() {
  const { t } = useTranslation();
  const summaryQuery = api.treasury.hooks.useGetTreasurySummary();

  const cards = useMemo(() => {
    if (!summaryQuery.data) {
      return [] as ClinicStatCard[];
    }
    return buildClinicCards(summaryQuery.data, t);
  }, [summaryQuery.data, t]);

  return {
    summary: summaryQuery.data,
    cards,
    isPending: summaryQuery.isPending
  };
}
