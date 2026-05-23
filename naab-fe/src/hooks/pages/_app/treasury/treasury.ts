import { useMemo } from 'react';
import {
  type TreasurySummaryResponse,
  mapConvexTreasurySummaryToResponse,
  treasury as treasuryHooks
} from '@/lib/convex/data/treasury';
import { useTranslation } from 'react-i18next';
import { buildTreasuryStatCards } from '@/hooks/pages/_app/treasury/treasury-stat-cards';

export function useTreasury() {
  const { t } = useTranslation();
  const summaryQuery = treasuryHooks.useGetTreasurySummary();
  const summary: TreasurySummaryResponse | undefined = useMemo(
    () =>
      summaryQuery.data === undefined
        ? undefined
        : mapConvexTreasurySummaryToResponse(summaryQuery.data),
    [summaryQuery.data]
  );

  const cards = useMemo(
    () => (summary ? buildTreasuryStatCards(summary, t) : []),
    [summary, t]
  );

  return {
    summary,
    cards,
    isLoading: summaryQuery.isLoading
  };
}
