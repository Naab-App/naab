import { useQuery } from '@tanstack/react-query';

import { treasuryKeys } from './keys';
import { getTreasuryBalanceFn, getTreasurySummaryFn } from './requests';
import type { TreasuryQueryOptions, TreasuryQueryParams } from './types';

export const treasury = {
  useGetTreasuryBalance: (
    params?: TreasuryQueryParams,
    options?: TreasuryQueryOptions<
      Awaited<ReturnType<typeof getTreasuryBalanceFn>>
    >
  ) => {
    return useQuery({
      queryKey: treasuryKeys.balance(params),
      queryFn: () => getTreasuryBalanceFn(params),
      ...options
    });
  },

  useGetTreasurySummary: (
    params?: TreasuryQueryParams,
    options?: TreasuryQueryOptions<
      Awaited<ReturnType<typeof getTreasurySummaryFn>>
    >
  ) => {
    return useQuery({
      queryKey: treasuryKeys.summary(params),
      queryFn: () => getTreasurySummaryFn(params),
      ...options
    });
  }
};
