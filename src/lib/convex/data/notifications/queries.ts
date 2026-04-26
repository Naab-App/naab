import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  list: makeConvexQuery(convexApi.notifications.listMine),

  unreadCount: makeConvexQuery(convexApi.notifications.getUnreadCount)
};

export const toNotificationListRequestArgs = queries.list.args;
export const toUnreadNotificationsCountRequestArgs = queries.unreadCount.args;
