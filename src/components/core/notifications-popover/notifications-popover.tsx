import { useMemo } from 'react';

import { api } from '@/api';
import { BellIcon, ChecksIcon, XIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { NotificationItem } from './notification-item';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common';
import { useNotificationsStream } from '@/hooks/common/use-notifications-stream';
import { useNotificationsStore } from '@/stores/notifications';

export function NotificationsPopover() {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const storeNotifications = useNotificationsStore(
    (state) => state.notifications
  );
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
  const notifications = useMemo(() => {
    const rqNotifications = notificationsData?.data ?? [];
    const rqIds = new Set(rqNotifications.map((n) => n.id));
    const sseOnlyNotifications = storeNotifications.filter(
      (n) => !rqIds.has(n.id)
    );
    return [...sseOnlyNotifications, ...rqNotifications];
  }, [notificationsData?.data, storeNotifications]);
  const unreadCount = unreadCountData?.count ?? 0;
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
  const content = (
    <>
      <div className="flex flex-col gap-2 px-4 py-3 border-b border-border-subtle bg-background-surface">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-text-primary">
            {t('notifications.title')}
          </h3>
          {isMobile && (
            <DialogClose asChild>
              <button
                type="button"
                className="flex items-center justify-center cursor-pointer size-8 rounded-lg hover:bg-background-subtle transition-colors"
                aria-label={t('common.close')}
              >
                <XIcon className="size-5 text-text-secondary" weight="bold" />
              </button>
            </DialogClose>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            className="flex items-center cursor-pointer gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors self-start"
          >
            <ChecksIcon className="size-4" weight="bold" />
            {t('notifications.markAllAsRead')}
          </button>
        )}
      </div>
      <ScrollArea className="max-h-[calc(100dvh-64px)] md:max-h-96 overflow-auto">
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
    </>
  );
  if (isMobile) {
    return (
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
                  variant="ghost"
                  size="equal"
                  onClick={() => handleOpenChange(true)}
                  aria-label={t('common.tooltips.notifications')}
                />
              }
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
            </TooltipTrigger>
            <TooltipContent>
              {t('common.tooltips.notifications')}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <DialogContent
          className="min-h-[75dvh] max-h-[90dvh] rounded-t-2xl border-0 shadow-xl p-0 top-auto bottom-0 translate-y-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom"
          showCloseButton={false}
        >
          {content}
        </DialogContent>
      </Dialog>
    );
  }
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
            </TooltipTrigger>
          </PopoverTrigger>
          <TooltipContent>{t('common.tooltips.notifications')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent
        align="end"
        className="w-96 p-0 overflow-hidden"
        sideOffset={0}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}
