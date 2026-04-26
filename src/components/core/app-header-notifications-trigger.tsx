import { useCallback, useEffect, useRef, useState } from 'react';
import { notifications as notificationHooks } from '@/lib/convex/data/notifications';
import { BellIcon } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useDynamicPopoverTrigger } from '@/components/ui/dynamic-popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const BELL_REMINDER_INTERVAL_MS = 7000;

interface AppHeaderNotificationsTriggerProps {
  isOpen: boolean;
}

export function AppHeaderNotificationsTrigger(
  props: AppHeaderNotificationsTriggerProps
) {
  const { t } = useTranslation();
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (state) => state.appearance.reduceMotion
  );
  const disableBellMotion = !!(systemReducedMotion || appReduceMotion);
  const [bellWiggleKey, setBellWiggleKey] = useState(0);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const previousUnreadCountRef = useRef<number | null>(null);
  const unreadCountQuery = notificationHooks.useGetUnreadNotificationsCount();
  const unreadCount = unreadCountQuery.data ?? 0;

  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger(
    'notifications',
    0
  );

  const handleOpenRequest = useCallback(
    (source: 'keyboard' | 'pointer') => {
      // #region agent log
      fetch(
        'http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Debug-Session-Id': '2ad89a'
          },
          body: JSON.stringify({
            sessionId: '2ad89a',
            runId: 'initial',
            hypothesisId: 'H1,H2,H3,H5',
            location:
              'src/components/core/app-header-notifications-trigger.tsx:42',
            message: 'notifications trigger open request',
            data: {
              source,
              isOpenBefore: props.isOpen,
              unreadCount,
              unreadPending: unreadCountQuery.isPending,
              unreadFetching: unreadCountQuery.isFetching,
              performanceNow:
                typeof performance !== 'undefined'
                  ? Math.round(performance.now())
                  : null
            },
            timestamp: Date.now()
          })
        }
      ).catch(() => {});
      // #endregion

      toggle();
    },
    [
      props.isOpen,
      toggle,
      unreadCount,
      unreadCountQuery.isFetching,
      unreadCountQuery.isPending
    ]
  );

  useEffect(() => {
    if (!hasNewNotification || disableBellMotion) return;
    setBellWiggleKey((key) => key + 1);
  }, [hasNewNotification, disableBellMotion]);

  useEffect(() => {
    const previousUnreadCount = previousUnreadCountRef.current;

    if (previousUnreadCount === null) {
      previousUnreadCountRef.current = unreadCount;

      return;
    }

    if (unreadCount > previousUnreadCount && !props.isOpen) {
      setHasNewNotification(true);
    }

    if (unreadCount === 0 && hasNewNotification) {
      setHasNewNotification(false);
    }

    if (unreadCount !== previousUnreadCount) {
      previousUnreadCountRef.current = unreadCount;
    }
  }, [hasNewNotification, props.isOpen, setHasNewNotification, unreadCount]);

  useEffect(() => {
    if (!hasNewNotification || !disableBellMotion) return;
    setHasNewNotification(false);
  }, [hasNewNotification, disableBellMotion, setHasNewNotification]);

  useEffect(() => {
    if (unreadCount <= 0 || disableBellMotion) return;
    const id = window.setInterval(() => {
      setBellWiggleKey((key) => key + 1);
    }, BELL_REMINDER_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [unreadCount, disableBellMotion]);

  const handleBellAnimationComplete = useCallback(() => {
    setHasNewNotification(false);
  }, [setHasNewNotification]);

  return (
    <div>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                ref={ref as React.RefObject<HTMLButtonElement>}
                className="size-14 md:size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
                variant="ghost"
                size="equal"
                onClick={(e) => e.button === 0 && handleOpenRequest('pointer')}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') &&
                  (e.preventDefault(), handleOpenRequest('keyboard'))
                }
                {...triggerProps}
              />
            }
          >
            <motion.div
              key={bellWiggleKey}
              initial={{ rotate: 0 }}
              animate={
                disableBellMotion || bellWiggleKey === 0
                  ? { rotate: 0 }
                  : { rotate: [0, -10, 10, -6, 6, 0] }
              }
              transition={{
                duration: disableBellMotion || bellWiggleKey === 0 ? 0 : 0.6,
                ease: 'easeInOut'
              }}
              onAnimationComplete={
                disableBellMotion || bellWiggleKey === 0
                  ? undefined
                  : handleBellAnimationComplete
              }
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
