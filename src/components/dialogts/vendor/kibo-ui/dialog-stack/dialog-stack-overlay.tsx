'use client';

import { useCallback, useContext } from 'react';
import { AnimatePresence, type HTMLMotionProps, motion } from 'motion/react';
import { Portal } from 'radix-ui';
import {
  DialogStackContext,
  OVERLAY_ANIMATION
} from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const REDUCED_OVERLAY_ANIMATION = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 1 },
  transition: { duration: 0 }
};

export type DialogStackOverlayProps = Omit<HTMLMotionProps<'div'>, 'ref'>;

export function DialogStackOverlay(props: DialogStackOverlayProps) {
  const { className, ...overlayProps } = props;
  const context = useContext(DialogStackContext);
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );

  if (!context) {
    throw new Error('DialogStackOverlay must be used within a DialogStack');
  }

  const handleClick = useCallback(() => {
    if (context.activeIndex > 0) {
      context.onOverlayBack?.(context.activeIndex);
      context.setActiveIndex(context.activeIndex - 1);

      return;
    }

    context.setIsOpen(false);
  }, [context]);

  const animation = reduceMotion
    ? REDUCED_OVERLAY_ANIMATION
    : OVERLAY_ANIMATION;

  return (
    <Portal.Root>
      <AnimatePresence>
        {context.isOpen && (
          <motion.div
            key={`${context.dialogId}-overlay`}
            className={cn(
              'pointer-events-auto fixed inset-0 z-50 bg-black/40',
              !reduceMotion && 'backdrop-blur-[2px]',
              className
            )}
            layout={false}
            initial={animation.initial}
            animate={animation.animate}
            exit={animation.exit}
            transition={animation.transition}
            onClick={handleClick}
            {...overlayProps}
          />
        )}
      </AnimatePresence>
    </Portal.Root>
  );
}
