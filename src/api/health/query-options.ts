import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  health: () =>
    tanstackQueryOptions({
      queryKey: keys.basic,
      queryFn: functions.getHealth,
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    }),

  detailedHealth: () =>
    tanstackQueryOptions({
      queryKey: keys.detailed,
      queryFn: functions.getDetailedHealth,
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT
    })
};

export const healthQueryOptions = queryOptions.health;
export const detailedHealthQueryOptions = queryOptions.detailedHealth;
