import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { TreasuryQueryParams } from '../common/api-types';

export const queryOptions = {
  balance: (params?: TreasuryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.balance(params),
      queryFn: () => functions.getTreasuryBalance(params),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    }),
  summary: (params?: TreasuryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreasurySummary(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    })
};

export const treasuryBalanceQueryOptions = queryOptions.balance;
export const treasurySummaryQueryOptions = queryOptions.summary;
