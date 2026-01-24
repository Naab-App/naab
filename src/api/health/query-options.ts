import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { healthKeys } from './keys';
import { getDetailedHealthFn, getHealthFn } from './requests';

export function healthQueryOptions() {
  return queryOptions({
    queryKey: healthKeys.basic,
    queryFn: getHealthFn,
    staleTime: STALE_TIME.SHORT,
    gcTime: GC_TIME.SHORT
  });
}

export function detailedHealthQueryOptions() {
  return queryOptions({
    queryKey: healthKeys.detailed,
    queryFn: getDetailedHealthFn,
    staleTime: STALE_TIME.SHORT,
    gcTime: GC_TIME.SHORT
  });
}
