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
  getRawValue: (summary: ClinicFinancialSummaryResponse) => string | number;
  getVariant?: (
    summary: ClinicFinancialSummaryResponse
  ) => ClinicStatCard['variant'];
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
  summary: ClinicFinancialSummaryResponse,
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

interface UseClinicOptions {
  enabled?: boolean;
}

export function useClinic(options?: UseClinicOptions) {
  const { t } = useTranslation();
  const summaryQuery = clinic.useGetFinancialSummary(undefined, {
    enabled: options?.enabled
  });
  const summary = summaryQuery.data;
  const isLoading = summaryQuery.isPending;

  const cards = useMemo(() => {
    if (!summary) {
      return [] as ClinicStatCard[];
    }

    return buildClinicCards(summary, t);
  }, [summary, t]);

  return {
    summary,
    cards,
    isLoading
  };
}
