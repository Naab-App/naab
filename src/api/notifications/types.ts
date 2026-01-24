import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type NotificationListResponse =
  paths['/api/v1/notifications']['get']['responses']['200']['content']['application/json'];

export type NotificationResponse = NotificationListResponse['data'][number];

export type NotificationType = NotificationResponse['type'];

export type UnreadCountResponse =
  paths['/api/v1/notifications/unread-count']['get']['responses']['200']['content']['application/json'];

export type MarkAsReadResponse =
  paths['/api/v1/notifications/{notificationId}/read']['patch']['responses']['200']['content']['application/json'];

export type GetNotificationsQueryParams =
  paths['/api/v1/notifications']['get']['parameters']['query'];

export type NotificationsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
