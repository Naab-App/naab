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

function getNotificationsReadAt(
  ctx: Pick<AuthedMutationCtx, 'currentUser'>
): number | null {
  const readAt = ctx.currentUser.notificationsReadAt;

  return typeof readAt === 'number' ? readAt : null;
}

function isNotificationRead(
  notification: Doc<'notifications'>,
  notificationsReadAt: number | null
): boolean {
  return (
    notification.isRead ||
    (notificationsReadAt !== null &&
      notification.updatedAt <= notificationsReadAt)
  );
}

function applyNotificationReadWatermark(
  notification: Doc<'notifications'>,
  notificationsReadAt: number | null
): Doc<'notifications'> {
  if (
    notification.isRead ||
    notificationsReadAt === null ||
    notification.updatedAt > notificationsReadAt
  ) {
    return notification;
  }

  return {
    ...notification,
    isRead: true,
    readAt: notification.readAt ?? notificationsReadAt
  };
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
    const notificationsReadAt = getNotificationsReadAt(ctx);
    const notifications = args.unreadOnly
      ? notificationsReadAt === null
        ? await ctx.db
            .query('notifications')
            .withIndex('by_user_and_is_read_and_updated_at', (q) =>
              q.eq('userId', ctx.userId).eq('isRead', false)
            )
            .order('desc')
            .take(limit)
        : await ctx.db
            .query('notifications')
            .withIndex('by_user_and_is_read_and_updated_at', (q) =>
              q
                .eq('userId', ctx.userId)
                .eq('isRead', false)
                .gt('updatedAt', notificationsReadAt)
            )
            .order('desc')
            .take(limit)
      : await ctx.db
          .query('notifications')
          .withIndex('by_user_and_updated_at', (q) => q.eq('userId', ctx.userId))
          .order('desc')
          .take(limit);

    return notifications.map((notification) =>
      applyNotificationReadWatermark(notification, notificationsReadAt)
    );
  }
});

export const getUnreadCount = authedQuery({
  args: {},
  handler: async (ctx) => {
    const notificationsReadAt = getNotificationsReadAt(ctx);
    const unreadNotifications =
      notificationsReadAt === null
        ? await ctx.db
            .query('notifications')
            .withIndex('by_user_and_is_read_and_updated_at', (q) =>
              q.eq('userId', ctx.userId).eq('isRead', false)
            )
            .collect()
        : await ctx.db
            .query('notifications')
            .withIndex('by_user_and_is_read_and_updated_at', (q) =>
              q
                .eq('userId', ctx.userId)
                .eq('isRead', false)
                .gt('updatedAt', notificationsReadAt)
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
    const notificationsReadAt = getNotificationsReadAt(ctx);
    if (isNotificationRead(notification, notificationsReadAt)) {
      return {
        notificationId: notification._id,
        isRead: true,
        readAt: notification.readAt ?? notificationsReadAt
      };
    }

    const now = Date.now();
    await ctx.db.patch(notification._id, {
      isRead: true,
      readAt: now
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
    const now = Date.now();
    await ctx.db.patch(ctx.userId, {
      notificationsReadAt: now
    });

    return { updatedCount: 0, readAt: now };
  }
});
