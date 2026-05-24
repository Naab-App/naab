import { v } from 'convex/values';
import { authedMutation, authedQuery } from './functions';
import {
  countUnreadUserNotifications,
  listUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationRead
} from './model/notifications/inbox';

export const listMine = authedQuery({
  args: {
    limit: v.optional(v.number()),
    unreadOnly: v.optional(v.boolean())
  },
  handler: (ctx, args) => listUserNotifications(ctx, args)
});

export const getUnreadCount = authedQuery({
  args: {},
  handler: (ctx) => countUnreadUserNotifications(ctx)
});

export const markAsRead = authedMutation({
  args: {
    notificationId: v.id('notifications')
  },
  handler: (ctx, args) =>
    markUserNotificationRead(ctx, args.notificationId)
});

export const markAllAsRead = authedMutation({
  args: {},
  handler: (ctx) => markAllUserNotificationsRead(ctx)
});
