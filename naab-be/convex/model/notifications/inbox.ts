import type { Doc, Id } from '../../_generated/dataModel';
import type { AuthedMutationCtx, AuthedQueryCtx } from '../../functions';
import { AppError, ERROR_CODES } from '../../lib/errors';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

type InboxReadCtx = Pick<AuthedQueryCtx, 'db' | 'userId' | 'currentUser'>;
type InboxWriteCtx = Pick<AuthedMutationCtx, 'db' | 'userId' | 'currentUser'>;

function readWatermark(
  user: Pick<Doc<'users'>, 'notificationsReadAt'>
): number | null {
  const readAt = user.notificationsReadAt;

  return typeof readAt === 'number' ? readAt : null;
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) {
    return DEFAULT_LIMIT;
  }

  return Math.min(Math.max(limit, 1), MAX_LIMIT);
}

function isRead(
  notification: Doc<'notifications'>,
  watermark: number | null
): boolean {
  return (
    notification.isRead ||
    (watermark !== null && notification.updatedAt <= watermark)
  );
}

function withReadWatermark(
  notification: Doc<'notifications'>,
  watermark: number | null
): Doc<'notifications'> {
  if (!watermark || notification.isRead || notification.updatedAt > watermark) {
    return notification;
  }

  return {
    ...notification,
    isRead: true,
    readAt: notification.readAt ?? watermark
  };
}

function unreadQuery(
  ctx: Pick<InboxReadCtx, 'db' | 'userId'>,
  watermark: number | null
) {
  return ctx.db
    .query('notifications')
    .withIndex('by_user_and_is_read_and_updated_at', (q) => {
      const filter = q.eq('userId', ctx.userId).eq('isRead', false);

      return watermark === null
        ? filter
        : filter.gt('updatedAt', watermark);
    })
    .order('desc');
}

export async function listUserNotifications(
  ctx: InboxReadCtx,
  args: { limit?: number; unreadOnly?: boolean }
) {
  const limit = clampLimit(args.limit);
  const watermark = readWatermark(ctx.currentUser);
  const rows = args.unreadOnly
    ? await unreadQuery(ctx, watermark).take(limit)
    : await ctx.db
        .query('notifications')
        .withIndex('by_user_and_updated_at', (q) => q.eq('userId', ctx.userId))
        .order('desc')
        .take(limit);

  return rows.map((row) => withReadWatermark(row, watermark));
}

export async function countUnreadUserNotifications(ctx: InboxReadCtx) {
  const watermark = readWatermark(ctx.currentUser);
  const rows = await unreadQuery(ctx, watermark).collect();

  return rows.length;
}

async function requireOwnedNotification(
  ctx: Pick<AuthedMutationCtx, 'db' | 'userId'>,
  notificationId: Id<'notifications'>
) {
  const notification = await ctx.db.get(notificationId);
  if (!notification || notification.userId !== ctx.userId) {
    throw new AppError(ERROR_CODES.NOTIFICATION_NOT_FOUND);
  }

  return notification;
}

export async function markUserNotificationRead(
  ctx: InboxWriteCtx,
  notificationId: Id<'notifications'>
) {
  const notification = await requireOwnedNotification(ctx, notificationId);
  const watermark = readWatermark(ctx.currentUser);
  if (isRead(notification, watermark)) {
    return {
      notificationId: notification._id,
      isRead: true,
      readAt: notification.readAt ?? watermark
    };
  }

  const readAt = Date.now();
  await ctx.db.patch(notification._id, { isRead: true, readAt });

  return {
    notificationId: notification._id,
    isRead: true,
    readAt
  };
}

export async function markAllUserNotificationsRead(
  ctx: Pick<AuthedMutationCtx, 'db' | 'userId'>
) {
  const readAt = Date.now();
  await ctx.db.patch(ctx.userId, { notificationsReadAt: readAt });

  return { readAt };
}
