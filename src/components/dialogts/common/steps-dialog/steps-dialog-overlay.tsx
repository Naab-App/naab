'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  OVERLAY_ANIMATION,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const REDUCED_OVERLAY_ANIMATION = {
  open: { opacity: 1 },
  closed: { opacity: 1 },
  transition: { duration: 0 }
};

const STANDARD_OVERLAY_ANIMATION = {
  open: OVERLAY_ANIMATION.animate,
  closed: OVERLAY_ANIMATION.exit,
  transition: OVERLAY_ANIMATION.transition
};

interface StepsDialogOverlayProps extends React.ComponentProps<
  typeof DialogPrimitive.Overlay
> {}

export function StepsDialogOverlay(props: StepsDialogOverlayProps) {
  const context = React.useContext(StepsDialogContext);
  const open = context?.open ?? false;
  const disableAnimations = context?.disableAnimations ?? false;
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const animation =
    reduceMotion || disableAnimations
      ? REDUCED_OVERLAY_ANIMATION
      : STANDARD_OVERLAY_ANIMATION;

  return (
    <DialogPrimitive.Overlay forceMount asChild {...props}>
      <motion.div
        data-slot="steps-dialog-overlay"
        className={cn(
          'pointer-events-auto fixed inset-0 bg-black/40 backface-hidden [-webkit-backface-visibility:hidden]',
          !reduceMotion && !disableAnimations && 'backdrop-blur-[2px]',
          props.className
        )}
        initial={animation.closed}
        animate={open ? animation.open : animation.closed}
        transition={animation.transition}
      />
    </DialogPrimitive.Overlay>
  );
}
