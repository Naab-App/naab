import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type NotificationListResponse = FunctionReturnType<
  typeof api.notifications.listMine
>;
export type NotificationResponse = NotificationListResponse[number];

export type UnreadNotificationsCountResponse = FunctionReturnType<
  typeof api.notifications.getUnreadCount
>;

export type MarkNotificationAsReadRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.notifications.markAsRead>
>;
export type MarkNotificationAsReadResponse = FunctionReturnType<
  typeof api.notifications.markAsRead
>;

export type MarkAllNotificationsAsReadResponse = FunctionReturnType<
  typeof api.notifications.markAllAsRead
>;

export type GetNotificationsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.notifications.listMine>
>;

export interface NotificationsQueryOptions {
  enabled?: boolean;
}
