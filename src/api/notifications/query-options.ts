import { queryOptions } from '@tanstack/react-query';

import { notificationsKeys } from './keys';
import { getNotificationsFn, getUnreadCountFn } from './requests';
import type { GetNotificationsQueryParams } from './types';

const SSE_QUERY_OPTIONS = {
  staleTime: Infinity,
  gcTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnMount: false,
  refetchOnReconnect: false
} as const;

export function notificationsListQueryOptions(
  params?: GetNotificationsQueryParams
) {
  return queryOptions({
    queryKey: notificationsKeys.list(params),
    queryFn: () => getNotificationsFn(params),
    ...SSE_QUERY_OPTIONS
  });
}

export function notificationsUnreadCountQueryOptions() {
  return queryOptions({
    queryKey: notificationsKeys.unreadCount(),
    queryFn: () => getUnreadCountFn(),
    ...SSE_QUERY_OPTIONS
  });
}
