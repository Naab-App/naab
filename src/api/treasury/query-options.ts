import { queryOptions } from '@tanstack/react-query';

import { treasuryKeys } from './keys';
import { getTreasuryBalanceFn, getTreasurySummaryFn } from './requests';
import type { TreasuryQueryParams } from './types';

export function treasuryBalanceQueryOptions(params?: TreasuryQueryParams) {
  return queryOptions({
    queryKey: treasuryKeys.balance(params),
    queryFn: () => getTreasuryBalanceFn(params)
  });
}

export function treasurySummaryQueryOptions(params?: TreasuryQueryParams) {
  return queryOptions({
    queryKey: treasuryKeys.summary(params),
    queryFn: () => getTreasurySummaryFn(params)
  });
}
