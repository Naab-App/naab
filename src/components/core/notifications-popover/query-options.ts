import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';

export { NOTIFICATIONS_POPOVER_LIMIT } from '@/constants/core/notifications-popover';

const loadNotificationsPopover = async () => ({ NotificationsContent });

export const queryOptions = {
  lazy: loadNotificationsPopover
} as const;

export const LazyNotificationsContent = NotificationsContent;

export const preloadNotificationsPopover = () =>
  queryOptions.lazy().then(() => undefined);
