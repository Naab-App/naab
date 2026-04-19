import { useCallback, useState } from 'react';
import type { ConvexNotification } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { BellIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation as useConvexMutation } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { NotificationItem } from '@/components/core/notifications-popover/notification-item';
import { NotificationsHeader } from '@/components/core/notifications-popover/notifications-header';
import { NOTIFICATIONS_POPOVER_LIMIT } from '@/components/core/notifications-popover/query-options';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useDirection } from '@/hooks/common/use-direction';
import {
  useConvexNotifications,
  useConvexUnreadNotificationsCount
} from '@/hooks/core/use-convex-notifications';

function isExternalActionUrl(actionUrl: string): boolean {
  return /^https?:\/\//.test(actionUrl);
}

export function NotificationsContent() {
  const { t } = useTranslation();
  const direction = useDirection();
  const { close } = useDynamicPopover();
  const navigate = useNavigate();
  const { notifications, isLoading } = useConvexNotifications({
    limit: NOTIFICATIONS_POPOVER_LIMIT
  });
  const { unreadCount } = useConvexUnreadNotificationsCount();
  const markAsRead = useConvexMutation(convexApi.notifications.markAsRead);
  const markAllAsRead = useConvexMutation(
    convexApi.notifications.markAllAsRead
  );
  const [pendingNotificationIds, setPendingNotificationIds] = useState<
    string[]
  >([]);
  const [isMarkAllPending, setIsMarkAllPending] = useState(false);

  const markNotificationAsRead = useCallback(
    async (notification: ConvexNotification) => {
      if (
        notification.isRead ||
        pendingNotificationIds.includes(notification._id)
      ) {
        return;
      }

      setPendingNotificationIds((current) => [...current, notification._id]);

      try {
        await markAsRead({ notificationId: notification._id });
      } catch (error) {
        handleConvexError(error, { forceToast: true });
      } finally {
        setPendingNotificationIds((current) =>
          current.filter(
            (notificationId) => notificationId !== notification._id
          )
        );
      }
    },
    [markAsRead, pendingNotificationIds]
  );

  const handleNotificationClick = useCallback(
    async (notification: ConvexNotification) => {
      if (!notification.isRead) {
        await markNotificationAsRead(notification);
      }

      if (!notification.actionUrl) {
        return;
      }

      close();

      if (isExternalActionUrl(notification.actionUrl)) {
        window.location.assign(notification.actionUrl);

        return;
      }

      try {
        await navigate({ to: notification.actionUrl as never });
      } catch (error) {
        handleConvexError(error, { forceToast: true });
      }
    },
    [close, markNotificationAsRead, navigate]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (isMarkAllPending || unreadCount === 0) {
      return;
    }

    setIsMarkAllPending(true);

    try {
      await markAllAsRead({});
    } catch (error) {
      handleConvexError(error, { forceToast: true });
    } finally {
      setIsMarkAllPending(false);
    }
  }, [isMarkAllPending, markAllAsRead, unreadCount]);

  return (
    <div>
      <NotificationsHeader
        unreadCount={unreadCount}
        isMarkAllPending={isMarkAllPending}
        onMarkAllAsRead={handleMarkAllAsRead}
      />
      <div
        className="overflow-y-auto overscroll-contain md:max-h-96"
        style={{ direction }}
      >
        {isLoading ? (
          <div className="flex justify-center p-6">
            <LoadingSpinner size="xs" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="flex flex-col gap-2 bg-background-base p-2">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                isMarkingAsRead={pendingNotificationIds.includes(
                  notification._id
                )}
                onClick={handleNotificationClick}
                onMarkAsRead={markNotificationAsRead}
                isActionable={Boolean(notification.actionUrl)}
              />
            ))}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BellIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>{t('notifications.empty')}</EmptyTitle>
              <EmptyDescription>
                {t('notifications.emptyDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </div>
  );
}
