import { useCallback } from 'react';

import { api } from '@/api';
import { BellIcon, ChecksIcon, XIcon } from '@phosphor-icons/react';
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
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  usePopoverMode
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useNotificationsStore } from '@/stores/notifications';

function NotificationsHeader(props: {
  unreadCount: number;
  onMarkAllAsRead: () => void;
}) {
  const { t } = useTranslation();
  const mode = usePopoverMode();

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
      {mode === 'sheet' && (
        <PopoverClose asChild>
          <Button
            variant="ghost"
            size="equal"
            className="size-8"
            aria-label={t('common.close')}
          >
            <XIcon className="size-5 text-text-secondary" weight="bold" />
          </Button>
        </PopoverClose>
      )}
    </div>
  );
}

export function NotificationsPopover() {
  const { t } = useTranslation();
  const isOpen = useNotificationsStore((state) => state.isOpen);
  const toggle = useNotificationsStore((state) => state.toggle);
  const close = useNotificationsStore((state) => state.close);
  const hasNewNotification = useNotificationsStore(
    (state) => state.hasNewNotification
  );
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );
  const handleBellAnimationComplete = useCallback(() => {
    setHasNewNotification(false);
  }, [setHasNewNotification]);
  const { data: notificationsData } = api.notifications.hooks.useGetNotifications({
    limit: 20
  });
  const { data: unreadCountData } = api.notifications.hooks.useGetUnreadCount();
  const markAsReadMutation = api.notifications.hooks.useMarkAsRead();
  const markAllAsReadMutation = api.notifications.hooks.useMarkAllAsRead();
  const notifications = notificationsData?.data ?? [];
  const unreadCount = unreadCountData?.count ?? 0;
  const handleMarkAsRead = (id: string) => {
    markAsReadMutation.mutate(id);
  };
  const handleMarkAllAsRead = () => {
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
      <TooltipProvider>
        <Tooltip>
          <PopoverTrigger asChild>
            <TooltipTrigger
              render={
                <Button
                  className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
                  variant="ghost"
                  size="equal"
                  aria-label={t('common.tooltips.notifications')}
                />
              }
            >
              <motion.div
                animate={
                  hasNewNotification
                    ? { rotate: [0, -10, 10, -6, 6, 0] }
                    : { rotate: 0 }
                }
                transition={{ duration: 0.6, ease: 'easeInOut' }}
                onAnimationComplete={handleBellAnimationComplete}
              >
                <BellIcon className="size-6 text-text-secondary" />
              </motion.div>
              {unreadCount > 0 && (
                <span className="absolute top-3.5 end-3.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </TooltipTrigger>
          </PopoverTrigger>
          <TooltipContent>{t('common.tooltips.notifications')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent
        align="end"
        className="md:w-[350px] p-0 overflow-hidden"
        sideOffset={0}
      >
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
                <EmptyTitle>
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
