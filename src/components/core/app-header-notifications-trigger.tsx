import { useCallback, useEffect, useRef, useState } from 'react';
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
import { useConvexUnreadNotificationsCount } from '@/hooks/core/use-convex-notifications';
import { useNotificationsStore } from '@/stores/notifications';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const BELL_REMINDER_INTERVAL_MS = 7000;

export function AppHeaderNotificationsTrigger() {
  const { t } = useTranslation();
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (state) => state.appearance.reduceMotion
  );
  const disableBellMotion = !!(systemReducedMotion || appReduceMotion);
  const [bellWiggleKey, setBellWiggleKey] = useState(0);
  const previousUnreadCountRef = useRef<number | null>(null);
  const hasNewNotification = useNotificationsStore(
    (state) => state.hasNewNotification
  );
  const isNotificationsOpen = useNotificationsStore((state) => state.isOpen);
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );
  const { unreadCount } = useConvexUnreadNotificationsCount();

  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger(
    'notifications',
    0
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

    if (unreadCount > previousUnreadCount && !isNotificationsOpen) {
      setHasNewNotification(true);
    }

    if (unreadCount === 0 && hasNewNotification) {
      setHasNewNotification(false);
    }

    if (unreadCount !== previousUnreadCount) {
      previousUnreadCountRef.current = unreadCount;
    }
  }, [
    hasNewNotification,
    isNotificationsOpen,
    setHasNewNotification,
    unreadCount
  ]);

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
                aria-label={t('common.tooltips.notifications')}
                onClick={(e) => e.button === 0 && toggle()}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') &&
                  (e.preventDefault(), toggle())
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
