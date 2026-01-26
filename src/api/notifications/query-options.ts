import { queryOptions } from '@tanstack/react-query';

import { notificationsKeys } from './keys';
import { getNotificationsFn, getUnreadCountFn } from './requests';
import type { GetNotificationsQueryParams } from './types';

const NOTIFICATIONS_STALE_TIME = Infinity;

export function notificationsListQueryOptions(
  params?: GetNotificationsQueryParams
) {
  return queryOptions({
    queryKey: notificationsKeys.list(params),
    queryFn: () => getNotificationsFn(params),
    staleTime: NOTIFICATIONS_STALE_TIME
  });
}

export function notificationsUnreadCountQueryOptions() {
  return queryOptions({
    queryKey: notificationsKeys.unreadCount(),
    queryFn: () => getUnreadCountFn(),
    staleTime: NOTIFICATIONS_STALE_TIME
  });
}
