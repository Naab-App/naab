import { useMemo } from 'react';
import { api as convexApi, type TreasurySummaryResponse } from '@/lib/convex/api';
import {
  buildTreasurySummaryConvexArgs,
  mapConvexTreasurySummaryToResponse
} from '@/lib/convex/treasury-mappers';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { BankIcon, ChartLineUpIcon, UsersIcon } from '@phosphor-icons/react';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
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

function buildTreasuryCards(
  summary: TreasurySummaryResponse,
  t: (key: string) => string
): TreasuryStatCard[] {
  return TREASURY_CARD_DEFINITIONS.map((definition) => {
    return {
      title: t(definition.titleKey),
      value: formatCurrency(definition.getValue(summary)),
      icon: definition.icon
    };
  });
}

export function useTreasury() {
  const { t } = useTranslation();
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const args = useMemo(
    () => buildTreasurySummaryConvexArgs(undefined),
    []
  );
  const liveSummary = useQuery(
    convexApi.treasury.getSummary,
    authedQuerySkip ? 'skip' : args
  );
  const summary: TreasurySummaryResponse | undefined = useMemo(
    () =>
      liveSummary === undefined
        ? undefined
        : mapConvexTreasurySummaryToResponse(liveSummary),
    [liveSummary]
  );
  const isLoading = !authedQuerySkip && liveSummary === undefined;

  const cards = useMemo(() => {
    if (!summary) {
      return [] as TreasuryStatCard[];
    }

    return buildTreasuryCards(summary, t);
  }, [summary, t]);

  return {
    summary,
    cards,
    isLoading
  };
}
