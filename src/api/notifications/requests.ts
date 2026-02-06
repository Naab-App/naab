import { apiClient } from '@/api/openapi-instance';

import type {
  GetNotificationsQueryParams,
  MarkAsReadResponse,
  NotificationListResponse
} from './types';

async function getNotificationsFn(
  params?: GetNotificationsQueryParams
): Promise<NotificationListResponse> {
  const response = await apiClient.GET('/api/v1/notifications', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get notifications');
  }

  const unreadCount =
    'unreadCount' in response.data && typeof response.data.unreadCount === 'number'
      ? response.data.unreadCount
      : response.data.data.filter((notification) => !notification.isRead).length;

  return {
    ...response.data,
    unreadCount
  };
}

async function markAsReadFn(
  notificationId: string
): Promise<MarkAsReadResponse> {
  const response = await apiClient.PATCH(
    '/api/v1/notifications/{notificationId}/read',
    {
      params: { path: { notificationId } }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from mark as read');
  }

  return response.data;
}

async function markAllAsReadFn(): Promise<MarkAsReadResponse> {
  const response = await apiClient.POST('/api/v1/notifications/mark-all-read');

  if (response.data === undefined) {
    throw new Error('No data returned from mark all as read');
  }

  return response.data;
}

export const functions = {
  getNotifications: getNotificationsFn,
  markAsRead: markAsReadFn,
  markAllAsRead: markAllAsReadFn
};

export { getNotificationsFn, markAsReadFn, markAllAsReadFn };
