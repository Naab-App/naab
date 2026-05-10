import { queries as notificationQueries } from '@/lib/convex/data/notifications';
import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';

const NOTIFICATIONS_POPOVER_LIST_PARAMS = {
  limit: 20
} as const;

const loadNotificationsPopover = async () => ({ NotificationsContent });

export const queryOptions = {
  list: () => notificationQueries.list(NOTIFICATIONS_POPOVER_LIST_PARAMS),
  listParams: NOTIFICATIONS_POPOVER_LIST_PARAMS,
  lazy: loadNotificationsPopover
} as const;

export const LazyNotificationsContent = NotificationsContent;

export const preloadNotificationsPopover = () =>
  queryOptions.lazy().then(() => undefined);
