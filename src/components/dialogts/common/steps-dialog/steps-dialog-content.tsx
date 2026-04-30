'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { StepsDialogContext } from '@/components/dialogts/common/steps-dialog/context';
import { StepsDialogOverlay } from '@/components/dialogts/common/steps-dialog/steps-dialog-overlay';
import { StepsDialogPortal } from '@/components/dialogts/common/steps-dialog/steps-dialog-portal';
import { DrawerContent } from '@/components/ui/drawer';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useDirection } from '@/hooks/common/direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';

interface StepsDialogContentProps extends React.ComponentProps<
  typeof DialogPrimitive.Content
> {
  showCloseButton?: boolean;
  maxWidth?: string;
  children: React.ReactNode;
}

export function StepsDialogContent(props: StepsDialogContentProps) {
  const {
    maxWidth: maxWidthProp,
    className,
    style,
    children,
    onOpenAutoFocus
  } = props;
  const maxWidth = maxWidthProp ?? 'md:max-w-[500px]';

  const context = React.useContext(StepsDialogContext);
  const dialogId = context?.dialogId ?? '';
  const open = context?.open ?? false;
  const visualOpen = context?.visualOpen ?? false;
  const disableAnimations = context?.disableAnimations ?? false;
  const presentation = context?.presentation ?? 'dialog';
  const direction = useDirection();
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const [floatingLayerContainer, setFloatingLayerContainer] =
    React.useState<HTMLDivElement | null>(null);

  const handleOpenAutoFocus = React.useCallback(
    (event: Event) => {
      if (presentation === 'drawer') {
        onOpenAutoFocus?.(event);
        if (event.defaultPrevented) {
          return;
        }

        event.preventDefault();

        return;
      }
      handleOpenOverlayAutoFocus(event, onOpenAutoFocus);
    },
    [onOpenAutoFocus, presentation]
  );

  const contentAnimation =
    reduceMotion || disableAnimations
      ? {
          open: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          closed: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          transition: { duration: 0 }
        }
      : {
          open: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          closed: { opacity: 0, scale: 0.95, x: '-50%', y: '-50%' },
          transition: { duration: 0.15, ease: 'easeInOut' as const }
        };

  if (presentation === 'drawer') {
    return (
      <DrawerContent
        side="bottom"
        showCloseButton={false}
        className={cn(
          'relative flex min-h-0 w-full max-h-[95dvh] flex-col gap-0 overflow-hidden p-0 shadow-lg',
          className
        )}
        dir={direction}
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={(e) => e.preventDefault()}
        style={style}
      >
        <FloatingLayerProvider container={floatingLayerContainer}>
          {children}
        </FloatingLayerProvider>
        <div
          ref={setFloatingLayerContainer}
          data-slot="steps-dialog-floating-layer"
          className="pointer-events-none fixed inset-0 z-60"
        />
      </DrawerContent>
    );
  }

  const dialogSheet = (
    <motion.div
      data-slot="steps-dialog-content"
      layout={false}
      className={cn(
        'pointer-events-auto fixed flex min-h-0 w-full flex-col overflow-hidden border bg-background p-0 shadow-lg outline-none',
        'inset-x-0 top-auto bottom-0 max-h-[95dvh] rounded-t-2xl',
        'md:inset-auto md:top-[50%] md:left-[50%] md:max-h-[85dvh] md:rounded-3xl',
        maxWidth,
        className
      )}
      style={style}
      initial={contentAnimation.closed}
      animate={open ? contentAnimation.open : contentAnimation.closed}
      transition={contentAnimation.transition}
    >
      <FloatingLayerProvider container={floatingLayerContainer}>
        {children}
      </FloatingLayerProvider>
    </motion.div>
  );

  return (
    <StepsDialogPortal>
      {visualOpen && (
        <div
          key={dialogId}
          className="fixed inset-0 z-50 pointer-events-none"
          dir={direction}
        >
          <StepsDialogOverlay />
          <div
            ref={setFloatingLayerContainer}
            data-slot="steps-dialog-floating-layer"
            className="fixed inset-0 z-60 pointer-events-none"
          />
          <DialogPrimitive.Content
            forceMount
            asChild
            onOpenAutoFocus={handleOpenAutoFocus}
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            {dialogSheet}
          </DialogPrimitive.Content>
        </div>
      )}
    </StepsDialogPortal>
  );
}
