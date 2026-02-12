import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME } from '@/api/common/constants';

import { keys } from './keys';
import { functions } from './requests';
import type { GetNotificationsQueryParams } from './types';

const NOTIFICATIONS_STALE_TIME = 1000 * 60 * 10;

const SSE_QUERY_OPTIONS = {
  staleTime: NOTIFICATIONS_STALE_TIME,
  gcTime: GC_TIME.LONG,
  refetchOnWindowFocus: false,
  refetchOnMount: false,
  refetchOnReconnect: true
} as const;

export const queryOptions = {
  list: (params?: GetNotificationsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getNotifications(params),
      ...SSE_QUERY_OPTIONS
    })
};

export const notificationsListQueryOptions = queryOptions.list;
