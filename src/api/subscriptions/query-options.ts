import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { subscriptionsKeys } from './keys';
import { listSubscriptionsFn } from './requests';

export function subscriptionsListQueryOptions(referenceId?: string) {
  return queryOptions({
    queryKey: [...subscriptionsKeys.list, referenceId],
    queryFn: () => listSubscriptionsFn(referenceId),
    enabled: !!referenceId,
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}
