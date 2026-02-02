import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { TreasuryQueryParams } from './types';

export const queryOptions = {
  balance: (params?: TreasuryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.balance(params),
      queryFn: () => functions.getTreasuryBalance(params)
    }),
  summary: (params?: TreasuryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreasurySummary(params)
    })
};

export const treasuryBalanceQueryOptions = queryOptions.balance;
export const treasurySummaryQueryOptions = queryOptions.summary;
