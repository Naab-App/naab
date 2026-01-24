import type { GetNotificationsQueryParams } from './types';

export const notificationsKeys = {
  all: ['notifications'] as const,

  lists: () => [...notificationsKeys.all, 'list'] as const,
  list: (params?: GetNotificationsQueryParams) =>
    [...notificationsKeys.lists(), params] as const,

  unreadCount: () => [...notificationsKeys.all, 'unread-count'] as const,

  markAsRead: ['notifications', 'mark-as-read'] as const,
  markAllAsRead: ['notifications', 'mark-all-as-read'] as const
};
