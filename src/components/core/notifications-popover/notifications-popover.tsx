import { useCallback } from 'react';
import { api } from '@/api';
import type { NotificationResponse } from '@/api/notifications/types';
import { BellIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { NotificationItem } from '@/components/core/notifications-popover/notification-item';
import { NotificationsHeader } from '@/components/core/notifications-popover/notifications-header';
import { queryOptions } from '@/components/core/notifications-popover/query-options';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useDirection } from '@/hooks/common/use-direction';
import { useOpenAssignedVisitNotification } from '@/hooks/core/use-open-assigned-visit-notification';

export function NotificationsContent() {
  const { t } = useTranslation();
  const direction = useDirection();
  const { close } = useDynamicPopover();
  const openAssignedVisitNotification = useOpenAssignedVisitNotification();

  const { data: notificationsData } =
    api.notifications.hooks.useGetNotifications(queryOptions.listParams);
  const markAsReadMutation = api.notifications.hooks.useMarkAsRead();
  const markAllAsReadMutation = api.notifications.hooks.useMarkAllAsRead();

  const notifications = notificationsData?.data ?? [];
  const unreadCount = notificationsData?.unreadCount ?? 0;

  const handleNotificationClick = useCallback(
    (notification: NotificationResponse) => {
      if (!notification.isRead) {
        markAsReadMutation.mutate(notification.id);
      }

      if (notification.type !== 'visit_assigned') {
        return;
      }

      close();
      void openAssignedVisitNotification(notification);
    },
    [close, markAsReadMutation, openAssignedVisitNotification]
  );

  const handleMarkAllAsRead = useCallback(() => {
    markAllAsReadMutation.mutate();
  }, [markAllAsReadMutation]);

  return (
    <div>
      <NotificationsHeader
        unreadCount={unreadCount}
        onMarkAllAsRead={handleMarkAllAsRead}
      />
      <div
        className="md:max-h-96 overflow-y-auto overscroll-contain"
        style={{ direction }}
      >
        {notifications.length > 0 ? (
          <div className="p-2 flex flex-col gap-2 bg-background-base">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onClick={handleNotificationClick}
                isActionable={notification.type === 'visit_assigned'}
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
