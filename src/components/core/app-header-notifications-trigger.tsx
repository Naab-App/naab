import { useCallback } from 'react';
import { api } from '@/api';
import { BellIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  queryOptions as notificationsPopoverQueryOptions,
  preloadNotificationsPopover
} from '@/components/core/notifications-popover/query-options';
import { Button } from '@/components/ui/button';
import { useDynamicPopoverTrigger } from '@/components/ui/dynamic-popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useNotificationsStore } from '@/stores/notifications';

export function AppHeaderNotificationsTrigger() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const hasNewNotification = useNotificationsStore(
    (state) => state.hasNewNotification
  );
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );
  const { data: notificationsData } =
    api.notifications.hooks.useGetNotifications(
      notificationsPopoverQueryOptions.listParams
    );
  const unreadCount = notificationsData?.unreadCount ?? 0;

  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger(
    'notifications',
    0
  );

  const handleBellAnimationComplete = useCallback(() => {
    setHasNewNotification(false);
  }, [setHasNewNotification]);

  const prefetchNotifications = useCallback(() => {
    void preloadNotificationsPopover();
    void queryClient.prefetchQuery(notificationsPopoverQueryOptions.list());
  }, [queryClient]);

  return (
    <div
      onPointerEnter={prefetchNotifications}
      onFocusCapture={prefetchNotifications}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                ref={ref as React.RefObject<HTMLButtonElement>}
                className="size-14 md:size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
                variant="ghost"
                size="equal"
                aria-label={t('common.tooltips.notifications')}
                onMouseDown={(e) => e.button === 0 && toggle()}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') &&
                  (e.preventDefault(), toggle())
                }
                {...triggerProps}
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
              <span className="absolute top-3 md:top-3.5 end-3 md:end-3.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </TooltipTrigger>
          <TooltipContent>{t('common.tooltips.notifications')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
