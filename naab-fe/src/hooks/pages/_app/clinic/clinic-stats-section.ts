import { useMemo } from 'react';
import { clinic } from '@/lib/convex/data/clinic';
import type { ClinicFinancialSummaryResponse } from '@/lib/convex/data/clinic';
import {
  BankIcon,
  ChartLineUpIcon,
  ShoppingCartIcon,
  UsersIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { StatCardProps } from '@/components/common/stat-card/stat-card';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

type ClinicStatsCard = Pick<StatCardProps, 'title' | 'value' | 'icon' | 'variant'>;

interface ClinicCardDefinition {
  titleKey: string;
  icon: typeof BankIcon;
  getRawValue: (summary: ClinicFinancialSummaryResponse) => string | number;
  getVariant?: (
    summary: ClinicFinancialSummaryResponse
  ) => ClinicStatsCard['variant'];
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

function buildClinicStatsCards(
  summary: ClinicFinancialSummaryResponse,
  t: (key: string) => string
): ClinicStatsCard[] {
  return CARD_DEFINITIONS.map((definition) => ({
    title: t(definition.titleKey),
    value: formatCurrency(definition.getRawValue(summary)),
    icon: definition.icon,
    variant: definition.getVariant?.(summary)
  }));
}

export function useClinicStatsSection() {
  const { t } = useTranslation();
  const summaryQuery = clinic.useGetFinancialSummary();
  const summary = summaryQuery.data;

  const cards = useMemo(() => {
    if (!summary) {
      return [] as ClinicStatsCard[];
    }

    return buildClinicStatsCards(summary, t);
  }, [summary, t]);

  return {
    cards,
    isLoading: summaryQuery.isPending
  };
}
