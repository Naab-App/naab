import type { TreasurySummaryResponse } from '@/lib/convex/data/treasury';
import { BankIcon, ChartLineUpIcon, UsersIcon } from '@phosphor-icons/react';
import { formatCurrency } from '@/utils/common/currency';

interface TreasuryStatCard {
  title: string;
  value: string;
  icon: typeof BankIcon;
}

interface TreasuryCardDefinition {
  titleKey: string;
  icon: typeof BankIcon;
  getValue: (summary: TreasurySummaryResponse) => number;
}

const TREASURY_CARD_DEFINITIONS: TreasuryCardDefinition[] = [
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

export function buildTreasuryStatCards(
  summary: TreasurySummaryResponse,
  t: (key: string) => string
): TreasuryStatCard[] {
  return TREASURY_CARD_DEFINITIONS.map((definition) => ({
    title: t(definition.titleKey),
    value: formatCurrency(definition.getValue(summary)),
    icon: definition.icon
  }));
}
