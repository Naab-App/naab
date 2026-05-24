import { useMemo } from 'react';
import {
  type TreasurySummaryResponse,
  mapConvexTreasurySummaryToResponse,
  treasury as treasuryHooks
} from '@/lib/convex/data/treasury';
import { BankIcon, ChartLineUpIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { StatCardProps } from '@/components/common/stat-card/stat-card';
import { formatCurrency } from '@/utils/common/currency';

type TreasuryStatsCard = Pick<StatCardProps, 'title' | 'value' | 'icon'>;

interface TreasuryCardDefinition {
  titleKey: string;
  icon: typeof BankIcon;
  getValue: (summary: TreasurySummaryResponse) => number;
}

const CARD_DEFINITIONS: TreasuryCardDefinition[] = [
  {
    titleKey: 'treasury.stats.totalRevenue',
    icon: ChartLineUpIcon,
    getValue: (summary) => Number(summary.totalRevenue) || 0
  },
  {
    titleKey: 'treasury.stats.clinicRevenue',
    icon: BankIcon,
    getValue: (summary) => Number(summary.clinicRevenue) || 0
  },
  {
    titleKey: 'treasury.stats.dentistPayouts',
    icon: UsersIcon,
    getValue: (summary) => Number(summary.dentistPayouts) || 0
  }
];

function buildTreasuryStatsCards(
  summary: TreasurySummaryResponse,
  t: (key: string) => string
): TreasuryStatsCard[] {
  return CARD_DEFINITIONS.map((definition) => ({
    title: t(definition.titleKey),
    value: formatCurrency(definition.getValue(summary)),
    icon: definition.icon
  }));
}

export function useTreasuryStatsSection() {
  const { t } = useTranslation();
  const summaryQuery = treasuryHooks.useGetTreasurySummary();
  const liveSummary = summaryQuery.data;
  const summary: TreasurySummaryResponse | undefined = useMemo(
    () =>
      liveSummary === undefined
        ? undefined
        : mapConvexTreasurySummaryToResponse(liveSummary),
    [liveSummary]
  );

  const cards = useMemo(() => {
    if (!summary) {
      return [] as TreasuryStatsCard[];
    }

    return buildTreasuryStatsCards(summary, t);
  }, [summary, t]);

  return {
    cards,
    isLoading: summaryQuery.isLoading
  };
}
