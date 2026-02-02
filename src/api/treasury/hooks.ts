import { useQuery } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { TreasuryQueryOptions, TreasuryQueryParams } from './types';

export const hooks = {
  useGetTreasuryBalance: (
    params?: TreasuryQueryParams,
    options?: TreasuryQueryOptions<
      Awaited<ReturnType<typeof functions.getTreasuryBalance>>
    >
  ) => {
    return useQuery({
      queryKey: keys.balance(params),
      queryFn: () => functions.getTreasuryBalance(params),
      ...options
    });
  },

  useGetTreasurySummary: (
    params?: TreasuryQueryParams,
    options?: TreasuryQueryOptions<
      Awaited<ReturnType<typeof functions.getTreasurySummary>>
    >
  ) => {
    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreasurySummary(params),
      ...options
    });
  }
};

export const treasury = hooks;
