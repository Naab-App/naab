import type { GetNotificationsQueryParams } from './types';

export const keys = {
  all: ['notifications'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetNotificationsQueryParams) =>
    [...keys.lists(), params] as const,

  unreadCount: () => [...keys.all, 'unread-count'] as const,

  markAsRead: ['notifications', 'mark-as-read'] as const,
  markAllAsRead: ['notifications', 'mark-all-as-read'] as const
};

export const notificationsKeys = keys;
