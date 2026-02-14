import { useCallback } from 'react';
import { api } from '@/api';
import { BellIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { NotificationItem } from '@/components/core/notifications-popover/notification-item';
import { NotificationsHeader } from '@/components/core/notifications-popover/notifications-header';
import { queryOptions } from '@/components/core/notifications-popover/query-options';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';

export function NotificationsContent() {
  const { t } = useTranslation();

  const { data: notificationsData } =
    api.notifications.hooks.useGetNotifications(queryOptions.listParams);
  const markAsReadMutation = api.notifications.hooks.useMarkAsRead();
  const markAllAsReadMutation = api.notifications.hooks.useMarkAllAsRead();

  const notifications = notificationsData?.data ?? [];
  const unreadCount = notificationsData?.unreadCount ?? 0;

  const handleMarkAsRead = useCallback(
    (id: string) => {
      markAsReadMutation.mutate(id);
    },
    [markAsReadMutation]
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
      <ScrollArea className="md:max-h-96 overflow-auto">
        {notifications.length > 0 ? (
          <div className="p-2 flex flex-col gap-2 bg-background-surface">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={handleMarkAsRead}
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
      </ScrollArea>
    </div>
  );
}
