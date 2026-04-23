import { useEffect, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery, useQueryClient } from '@/lib/convex/live-state';
import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import {
  buildTreasurySummaryConvexArgs,
  functions,
  mapConvexTreasurySummaryToResponse
} from './requests';

import type {
  TreasuryQueryOptions,
  TreasuryQueryParams
} from '../common/api-types';

function resolveTreasuryQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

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
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveTreasuryQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const convexArgs = useMemo(
      () => buildTreasurySummaryConvexArgs(params),
      [
        params?.endDate,
        params?.filter,
        params?.search,
        params?.startDate,
        params?.dentistSortBy,
        params?.dentistSortOrder,
        params?.transactionSortBy,
        params?.transactionSortOrder
      ]
    );
    const liveSummary = useConvexQuery(
      convexApi.treasury.getSummary,
      isEnabled ? convexArgs : 'skip'
    );

    useEffect(() => {
      if (!liveSummary) {
        return;
      }
      queryClient.setQueryData(
        keys.summary(params),
        mapConvexTreasurySummaryToResponse(liveSummary)
      );
    }, [liveSummary, params, queryClient]);

    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreasurySummary(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  }
};

export const treasury = hooks;
