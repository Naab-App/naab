import { queryOptions } from '@tanstack/react-query';

import { notificationsKeys } from './keys';
import { getNotificationsFn, getUnreadCountFn } from './requests';
import type { GetNotificationsQueryParams } from './types';

export function notificationsListQueryOptions(
  params?: GetNotificationsQueryParams
) {
  return queryOptions({
    queryKey: notificationsKeys.list(params),
    queryFn: () => getNotificationsFn(params)
  });
}

export function notificationsUnreadCountQueryOptions() {
  return queryOptions({
    queryKey: notificationsKeys.unreadCount(),
    queryFn: () => getUnreadCountFn()
  });
}
