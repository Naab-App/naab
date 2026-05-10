'use client';

import { useCallback, useContext } from 'react';
import { AnimatePresence, type HTMLMotionProps, motion } from 'motion/react';
import { Portal } from 'radix-ui';
import {
  DialogStackContext,
  OVERLAY_ANIMATION
} from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { cn } from '@/utils/common/cn';

export type DialogStackOverlayProps = Omit<HTMLMotionProps<'div'>, 'ref'>;

export function DialogStackOverlay(props: DialogStackOverlayProps) {
  const { className, ...overlayProps } = props;
  const context = useContext(DialogStackContext);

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

  return (
    <Portal.Root>
      <AnimatePresence>
        {context.isOpen && (
          <motion.div
            key={`${context.dialogId}-overlay`}
            className={cn(
              'pointer-events-auto fixed inset-0 z-50 bg-black/40',
              'backdrop-blur-[2px]',
              className
            )}
            layout={false}
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
            onClick={handleClick}
            {...overlayProps}
          />
        )}
      </AnimatePresence>
    </Portal.Root>
  );
}
