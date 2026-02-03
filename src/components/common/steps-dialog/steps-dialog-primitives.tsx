'use client';

import * as React from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';

import { OVERLAY_ANIMATION } from './context';
import { cn } from '@/utils/common';

export function StepsDialogTrigger(
  props: React.ComponentProps<typeof DialogPrimitive.Trigger>
) {
  return (
    <DialogPrimitive.Trigger data-slot="steps-dialog-trigger" {...props} />
  );
}

export function StepsDialogPortal(
  props: React.ComponentProps<typeof DialogPrimitive.Portal>
) {
  return (
    <DialogPrimitive.Portal
      data-slot="steps-dialog-portal"
      {...props}
      forceMount
    />
  );
}

export function StepsDialogClose(
  props: React.ComponentProps<typeof DialogPrimitive.Close>
) {
  return <DialogPrimitive.Close data-slot="steps-dialog-close" {...props} />;
}

interface StepsDialogOverlayProps
  extends React.ComponentProps<typeof DialogPrimitive.Overlay> { }

export function StepsDialogOverlay(props: StepsDialogOverlayProps) {
  return (
    <DialogPrimitive.Overlay forceMount asChild {...props}>
      <motion.div
        data-slot="steps-dialog-overlay"
        className={cn(
          'fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] pointer-events-auto backface-hidden [-webkit-backface-visibility:hidden]',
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

export function StepsDialogHeader(props: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="steps-dialog-header"
      className={cn(
        'flex flex-col gap-2 text-center sm:text-start',
        props.className
      )}
      {...props}
    />
  );
}

export function StepsDialogFooter(props: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="steps-dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        props.className
      )}
      {...props}
    />
  );
}

export function StepsDialogTitle(
  props: React.ComponentProps<typeof DialogPrimitive.Title>
) {
  return (
    <DialogPrimitive.Title
      data-slot="steps-dialog-title"
      className={cn(
        'text-lg leading-[1.5] font-medium text-start',
        props.className
      )}
      {...props}
    />
  );
}

export function StepsDialogDescription(
  props: React.ComponentProps<typeof DialogPrimitive.Description>
) {
  return (
    <DialogPrimitive.Description
      data-slot="steps-dialog-description"
      className={cn(
        'text-muted-foreground text-sm text-start',
        props.className
      )}
      {...props}
    />
  );
}
