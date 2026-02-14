import { lazy } from 'react';
import { notificationsListQueryOptions } from '@/api/notifications/query-options';

const NOTIFICATIONS_POPOVER_LIST_PARAMS = {
  limit: 20
} as const;

const loadNotificationsPopover = () =>
  import('@/components/core/notifications-popover/notifications-popover');

export const queryOptions = {
  list: () => notificationsListQueryOptions(NOTIFICATIONS_POPOVER_LIST_PARAMS),
  listParams: NOTIFICATIONS_POPOVER_LIST_PARAMS,
  lazy: loadNotificationsPopover
} as const;

export const LazyNotificationsContent = lazy(async () => {
  const module = await queryOptions.lazy();

  return {
    default: module.NotificationsContent
  };
});

export const preloadNotificationsPopover = () => queryOptions.lazy();
