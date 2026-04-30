import { notificationsListQueryOptions } from '@/api/notifications/query-options';
import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';

const NOTIFICATIONS_POPOVER_LIST_PARAMS = {
  limit: 20
} as const;

const loadNotificationsPopover = async () => ({ NotificationsContent });

export const queryOptions = {
  list: () => notificationsListQueryOptions(NOTIFICATIONS_POPOVER_LIST_PARAMS),
  listParams: NOTIFICATIONS_POPOVER_LIST_PARAMS,
  lazy: loadNotificationsPopover
} as const;

export const LazyNotificationsContent = NotificationsContent;

export const preloadNotificationsPopover = () =>
  queryOptions.lazy().then(() => undefined);
