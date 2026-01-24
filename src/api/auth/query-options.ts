import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { authKeys } from './keys';
import { getSessionFn } from './requests';

export function sessionQueryOptions() {
  return queryOptions({
    queryKey: authKeys.session,
    queryFn: getSessionFn,
    staleTime: STALE_TIME.STATIC,
    gcTime: GC_TIME.LONG
  });
}
