import { useCallback } from 'react';

import { BellIcon, ChecksIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { Button } from '@/components/ui/button';
import {
  DynamicPopoverClose,
  useDynamicPopover
} from '@/components/ui/dynamic-popover';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';

import { NotificationItem } from './notification-item';
import { queryOptions } from './query-options';

function NotificationsHeader(props: {
  unreadCount: number;
  onMarkAllAsRead: () => void;
}) {
  const { t } = useTranslation();
  const { isMobile } = useDynamicPopover();

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle bg-background-surface">
      <div className="flex items-center gap-3">
        <h3 className="text-base font-semibold text-text-primary">
          {t('notifications.title')}
        </h3>
        {props.unreadCount > 0 && (
          <Button
            variant="link"
            size="link"
            className="text-xs font-medium gap-1.5 text-primary hover:text-primary/80"
            prefixIcon={ChecksIcon}
            prefixIconProps={{ className: 'size-4', weight: 'bold' }}
            onClick={props.onMarkAllAsRead}
          >
            {t('notifications.markAllAsRead')}
          </Button>
        )}
      </div>
      {isMobile && (
        <DynamicPopoverClose asChild>
          <Button
            variant="ghost"
            size="equal"
            className="size-8"
            aria-label={t('common.close')}
          >
            <XIcon className="size-5 text-text-secondary" weight="bold" />
          </Button>
        </DynamicPopoverClose>
      )}
    </div>
  );
}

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
