import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { GetNotificationsQueryParams } from './types';

const SSE_QUERY_OPTIONS = {
  staleTime: Infinity,
  gcTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnMount: false,
  refetchOnReconnect: false
} as const;

export const queryOptions = {
  list: (params?: GetNotificationsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getNotifications(params),
      ...SSE_QUERY_OPTIONS
    }),
  unreadCount: () =>
    tanstackQueryOptions({
      queryKey: keys.unreadCount(),
      queryFn: () => functions.getUnreadCount(),
      ...SSE_QUERY_OPTIONS
    })
};

export const notificationsListQueryOptions = queryOptions.list;
export const notificationsUnreadCountQueryOptions = queryOptions.unreadCount;
