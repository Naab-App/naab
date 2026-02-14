'use client';

import type * as React from 'react';
import { motion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { OVERLAY_ANIMATION } from '@/components/dialogts/common/steps-dialog/context';
import { cn } from '@/utils/common/cn';

interface StepsDialogOverlayProps extends React.ComponentProps<
  typeof DialogPrimitive.Overlay
> {}

export function StepsDialogOverlay(props: StepsDialogOverlayProps) {
  return (
    <DialogPrimitive.Overlay forceMount asChild {...props}>
      <motion.div
        data-slot="steps-dialog-overlay"
        className={cn(
          'pointer-events-auto fixed inset-0 bg-black/40 backdrop-blur-[2px] backface-hidden [-webkit-backface-visibility:hidden]',
          props.className
        )}
        initial={OVERLAY_ANIMATION.initial}
        animate={OVERLAY_ANIMATION.animate}
        exit={OVERLAY_ANIMATION.exit}
        transition={OVERLAY_ANIMATION.transition}
      />
    </DialogPrimitive.Overlay>
  );
}
