import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  usage: () =>
    tanstackQueryOptions({
      queryKey: keys.usage,
      queryFn: functions.getSubscriptionUsage,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  list: (referenceId?: string) =>
    tanstackQueryOptions({
      queryKey: [...keys.list, referenceId],
      queryFn: () => functions.listSubscriptions(referenceId),
      enabled: !!referenceId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const subscriptionsUsageQueryOptions = queryOptions.usage;
export const subscriptionsListQueryOptions = queryOptions.list;
