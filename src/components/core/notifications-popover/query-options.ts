import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';

export const NOTIFICATIONS_POPOVER_LIMIT = 20;

const loadNotificationsPopover = async () => ({ NotificationsContent });

export const queryOptions = {
  lazy: loadNotificationsPopover
} as const;

export const LazyNotificationsContent = NotificationsContent;

export const preloadNotificationsPopover = () =>
  queryOptions.lazy().then(() => undefined);
