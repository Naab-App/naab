import { apiClient } from '@/api/openapi-instance';

import type {
  GetNotificationsQueryParams,
  MarkAsReadResponse,
  UnreadCountResponse
} from './types';

async function getNotificationsFn(params?: GetNotificationsQueryParams) {
  const response = await apiClient.GET('/api/v1/notifications', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get notifications');
  }

  return response.data;
}

async function getUnreadCountFn(): Promise<UnreadCountResponse> {
  const response = await apiClient.GET('/api/v1/notifications/unread-count');

  if (response.data === undefined) {
    throw new Error('No data returned from get unread count');
  }

  return response.data;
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
  getUnreadCount: getUnreadCountFn,
  markAsRead: markAsReadFn,
  markAllAsRead: markAllAsReadFn
};

export { getNotificationsFn, getUnreadCountFn, markAsReadFn, markAllAsReadFn };
