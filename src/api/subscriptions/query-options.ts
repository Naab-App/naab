import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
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
  plans: () =>
    tanstackQueryOptions({
      queryKey: keys.plans,
      queryFn: functions.getSubscriptionPlans,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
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
export const subscriptionsPlansQueryOptions = queryOptions.plans;
export const subscriptionsListQueryOptions = queryOptions.list;
