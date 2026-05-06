import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import {
  authedMutation,
  authedQuery,
  type AuthedMutationCtx
} from './functions';
import { AppError, ERROR_CODES } from './lib/errors';

const DEFAULT_NOTIFICATION_LIMIT = 50;
const MAX_NOTIFICATION_LIMIT = 100;

function clampNotificationLimit(limit: number | undefined): number {
  if (limit === undefined) {
    return DEFAULT_NOTIFICATION_LIMIT;
  }

  return Math.min(Math.max(limit, 1), MAX_NOTIFICATION_LIMIT);
}

async function getOwnedNotificationOrThrow(
  ctx: Pick<AuthedMutationCtx, 'db' | 'userId'>,
  notificationId: Id<'notifications'>
): Promise<Doc<'notifications'>> {
  const notification = await ctx.db.get(notificationId);
  if (!notification || notification.userId !== ctx.userId) {
    throw new AppError(ERROR_CODES.NOTIFICATION_NOT_FOUND);
  }

  return notification;
}

export const listMine = authedQuery({
  args: {
    limit: v.optional(v.number()),
    unreadOnly: v.optional(v.boolean())
  },
  handler: async (ctx, args) => {
    const limit = clampNotificationLimit(args.limit);
    const notifications = args.unreadOnly
      ? await ctx.db
          .query('notifications')
          .withIndex('by_user_and_is_read_and_updated_at', (q) =>
            q.eq('userId', ctx.userId).eq('isRead', false)
          )
          .order('desc')
          .take(limit)
      : await ctx.db
          .query('notifications')
          .withIndex('by_user_and_updated_at', (q) => q.eq('userId', ctx.userId))
          .order('desc')
          .take(limit);

    return notifications;
  }
});

export const getUnreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const unreadNotifications = await ctx.db
      .query('notifications')
      .withIndex('by_user_and_is_read_and_created_at', (q) =>
        q.eq('userId', ctx.userId).eq('isRead', false)
      )
      .collect();

    return unreadNotifications.length;
  }
});

export const markAsRead = authedMutation({
  args: {
    notificationId: v.id('notifications')
  },
  handler: async (ctx, args) => {
    const notification = await getOwnedNotificationOrThrow(ctx, args.notificationId);
    if (notification.isRead) {
      return {
        notificationId: notification._id,
        isRead: true,
        readAt: notification.readAt
      };
    }

    const now = Date.now();
    await ctx.db.patch(notification._id, {
      isRead: true,
      readAt: now,
      updatedAt: now
    });

    return {
      notificationId: notification._id,
      isRead: true,
      readAt: now
    };
  }
});

export const markAllAsRead = authedMutation({
  args: {},
  handler: async (ctx) => {
    const unreadNotifications = await ctx.db
      .query('notifications')
      .withIndex('by_user_and_is_read_and_created_at', (q) =>
        q.eq('userId', ctx.userId).eq('isRead', false)
      )
      .collect();

    if (unreadNotifications.length === 0) {
      return { updatedCount: 0 };
    }

    const now = Date.now();
    await Promise.all(
      unreadNotifications.map((notification) =>
        ctx.db.patch(notification._id, {
          isRead: true,
          readAt: now,
          updatedAt: now
        })
      )
    );

    return { updatedCount: unreadNotifications.length };
  }
});
