import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  info: (organizationId?: string) =>
    tanstackQueryOptions({
      queryKey: keys.info(organizationId),
      queryFn: functions.getSubscriptionInfo,
      enabled: !!organizationId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  usage: () =>
    tanstackQueryOptions({
      queryKey: keys.usage(),
      queryFn: functions.getSubscriptionUsage,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  plans: () =>
    tanstackQueryOptions({
      queryKey: keys.plans(),
      queryFn: functions.getSubscriptionPlans,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  list: (referenceId?: string) =>
    tanstackQueryOptions({
      queryKey: keys.list(referenceId),
      queryFn: () => functions.listSubscriptions(referenceId),
      enabled: !!referenceId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const subscriptionsInfoQueryOptions = queryOptions.info;
export const subscriptionsUsageQueryOptions = queryOptions.usage;
export const subscriptionsPlansQueryOptions = queryOptions.plans;
export const subscriptionsListQueryOptions = queryOptions.list;
