import { useEffect } from 'react';

import { api } from '@/api';
import { BellIcon, ChecksIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { NotificationItem } from './notification-item';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotificationsStream } from '@/hooks/common/use-notifications-stream';
import { useNotificationsStore } from '@/stores/notifications';

export function NotificationsPopover() {
  const { t } = useTranslation();
  const notifications = useNotificationsStore((state) => state.notifications);
  const setNotifications = useNotificationsStore(
    (state) => state.setNotifications
  );
  const setUnreadCount = useNotificationsStore((state) => state.setUnreadCount);
  const unreadCount = useNotificationsStore((state) => state.unreadCount);
  const isOpen = useNotificationsStore((state) => state.isOpen);
  const toggle = useNotificationsStore((state) => state.toggle);
  const close = useNotificationsStore((state) => state.close);
  const storeMarkAsRead = useNotificationsStore((state) => state.markAsRead);
  const storeMarkAllAsRead = useNotificationsStore(
    (state) => state.markAllAsRead
  );
  useNotificationsStream();
  const { data: notificationsData } = api.notifications.useGetNotifications(
    { limit: 20 },
    { refetchOnWindowFocus: true }
  );
  const { data: unreadCountData } = api.notifications.useGetUnreadCount();
  const markAsReadMutation = api.notifications.useMarkAsRead();
  const markAllAsReadMutation = api.notifications.useMarkAllAsRead();
  useEffect(() => {
    if (notificationsData?.data) {
      setNotifications(notificationsData.data);
    }
  }, [notificationsData, setNotifications]);
  useEffect(() => {
    if (unreadCountData?.count !== undefined) {
      setUnreadCount(unreadCountData.count);
    }
  }, [unreadCountData, setUnreadCount]);
  const handleMarkAsRead = (id: string) => {
    storeMarkAsRead(id);
    markAsReadMutation.mutate(id);
  };
  const handleMarkAllAsRead = () => {
    storeMarkAllAsRead();
    markAllAsReadMutation.mutate();
  };
  const handleOpenChange = (open: boolean) => {
    if (open) {
      toggle();
    } else {
      close();
    }
  };
  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
          variant="ghost"
          size="equal"
        >
          <motion.div
            animate={
              unreadCount > 0
                ? { rotate: [0, -10, 10, -6, 6, 0] }
                : { rotate: 0 }
            }
            transition={{
              repeat: unreadCount > 0 ? Infinity : 0,
              repeatDelay: 4,
              duration: 0.6,
              ease: 'easeInOut'
            }}
          >
            <BellIcon className="size-6 text-text-secondary" />
          </motion.div>
          {unreadCount > 0 && (
            <span className="absolute top-3.5 end-3.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-96 p-0 overflow-hidden"
        sideOffset={0}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle bg-background-surface">
          <h3 className="text-sm font-semibold text-text-primary">
            {t('notifications.title')}
          </h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="flex items-center cursor-pointer gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
            >
              <ChecksIcon className="size-4" weight="bold" />
              {t('notifications.markAllAsRead')}
            </button>
          )}
        </div>
        <ScrollArea className="max-h-[400px] overflow-auto">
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
            <Empty className="border-0 py-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BellIcon className="size-5" weight="duotone" />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  {t('notifications.empty')}
                </EmptyTitle>
                <EmptyDescription>
                  {t('notifications.emptyDescription')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
