import * as React from 'react';

import { XIcon } from '@phosphor-icons/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { DragHandle, useBreakpoint, useSwipeToDismiss } from '@/hooks/common';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { useDialogsStore } from '@/stores/dialogs';
import { cn } from '@/utils/common';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const LOADING_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 }
};

const CONTENT_ANIMATION_MOBILE = {
  initial: { opacity: 0, y: '100%' },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: '100%' },
  transition: { duration: 0.2, ease: 'easeOut' as const }
};

const CONTENT_ANIMATION_DESKTOP = {
  initial: { opacity: 0, scale: 0.99, x: '-50%', y: '-50%' },
  animate: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
  exit: { opacity: 0, scale: 0.95, x: '-50%', y: '-50%' },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const ENTER_PRESS_SPRING = {
  type: 'spring' as const,
  bounce: 0.35,
  duration: 0.3
};

const ENTER_PRESS_SCALE = 0.98;

type DialogContextValue = {
  open: boolean;
  isMobile: boolean;
  onClose: () => void;
  onEnterSubmit?: () => void;
  isEnterDisabled?: () => boolean;
};

const DialogContext = React.createContext<DialogContextValue | null>(null);

const INPUT_AUTOFOCUS_SELECTOR = 'input:not([type="hidden"]), textarea';

const getFirstFocusableInput = (container: HTMLElement) => {
  const candidates = container.querySelectorAll<HTMLElement>(
    INPUT_AUTOFOCUS_SELECTOR
  );

  for (const candidate of candidates) {
    if (
      candidate.matches('[disabled], [hidden], [aria-hidden="true"]') ||
      candidate.tabIndex < 0
    ) {
      continue;
    }

    return candidate;
  }

  return null;
};

function Dialog({
  open: openProp,
  defaultOpen,
  onOpenChange,
  onEnterSubmit,
  isEnterDisabled,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root> & {
  onEnterSubmit?: () => void;
  isEnterDisabled?: () => boolean;
}) {
  const isControlled = openProp !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(
    defaultOpen ?? false
  );
  const reactId = React.useId();
  const dialogIdRef = React.useRef(`dialog-${reactId}`);
  const { isMobile } = useBreakpoint();

  const open = isControlled ? openProp : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange]
  );

  const closeDialog = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  React.useEffect(() => {
    const dialogId = dialogIdRef.current;
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    if (open) {
      registerDialog(dialogId, closeDialog);
    } else {
      unregisterDialog(dialogId);
    }
    return () => {
      unregisterDialog(dialogId);
    };
  }, [open, closeDialog]);

  return (
    <DialogContext.Provider
      value={{ open, isMobile, onClose: closeDialog, onEnterSubmit, isEnterDisabled }}
    >
      <DialogPrimitive.Root
        data-slot="dialog"
        open={openProp}
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </DialogContext.Provider>
  );
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return (
    <DialogPrimitive.Portal data-slot="dialog-portal" {...props} forceMount />
  );
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay forceMount asChild {...props}>
      <motion.div
        data-slot="dialog-overlay"
        className={cn(
          'fixed inset-0 bg-black/40 transition-all duration-200 backdrop-blur-[2px]',
          className
        )}
        initial={OVERLAY_ANIMATION.initial}
        animate={OVERLAY_ANIMATION.animate}
        exit={OVERLAY_ANIMATION.exit}
        transition={OVERLAY_ANIMATION.transition}
      />
    </DialogPrimitive.Overlay>
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  showDragHandle,
  isLoading = false,
  style,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  showDragHandle?: boolean;
  isLoading?: boolean;
}) {
  const dialog = React.useContext(DialogContext);
  const open = dialog?.open ?? false;
  const onClose = dialog?.onClose ?? (() => {});
  const { isMobile } = useBreakpoint();
  const animation = isMobile
    ? CONTENT_ANIMATION_MOBILE
    : CONTENT_ANIMATION_DESKTOP;

  const motionValue = useMotionValue(0);
  const { dragProps } = useSwipeToDismiss({
    direction: 'down',
    onDismiss: onClose,
    disabled: !isMobile
  });

  const isEnterPressed = useDialogsStore((state) => state.isEnterPressed);
  const hasHandlers = useDialogsStore((state) => state.submitHandlers.size > 0);
  const showEnterPressAnimation = isEnterPressed && hasHandlers && open;

  useDialogSubmit({
    open,
    onSubmit: dialog?.onEnterSubmit,
    isDisabled: dialog?.isEnterDisabled
  });

  const handleOpenAutoFocus = React.useCallback(
    (event: Event) => {
      onOpenAutoFocus?.(event);

      if (event.defaultPrevented) {
        return;
      }

      const content = event.currentTarget as HTMLElement | null;
      if (!content) {
        return;
      }

      const firstInput = getFirstFocusableInput(content);
      event.preventDefault();

      if (firstInput) {
        firstInput.focus({ preventScroll: true });
      }
    },
    [onOpenAutoFocus]
  );

  const animateState = React.useMemo(() => {
    const base = animation.animate;
    if (showEnterPressAnimation) {
      return { ...base, scale: ENTER_PRESS_SCALE };
    }
    return base;
  }, [animation.animate, showEnterPressAnimation]);

  const transitionState = showEnterPressAnimation
    ? ENTER_PRESS_SPRING
    : animation.transition;

  const shouldShowDragHandle = showDragHandle ?? isMobile;

  return (
    <DialogPortal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50" style={{ direction: 'rtl' }}>
            <DialogOverlay />
            <DialogPrimitive.Content
              forceMount
              asChild
              onOpenAutoFocus={handleOpenAutoFocus}
              {...props}
            >
              <motion.div
                data-slot="dialog-content"
                className={cn(
                  'bg-background fixed grid w-full gap-3.5 md:gap-6 border shadow-lg',
                  'inset-x-0 bottom-0 top-auto rounded-t-2xl max-h-[95dvh] overflow-y-auto',
                  'md:inset-auto md:top-[50%] md:left-[50%] md:rounded-3xl md:max-h-[85dvh]',
                  className
                )}
                aria-busy={isLoading}
                style={isMobile ? { ...style, y: motionValue } : style}
                initial={animation.initial}
                animate={animateState}
                exit={animation.exit}
                transition={transitionState}
                {...(isMobile ? dragProps : {})}
              >
                {shouldShowDragHandle && (
                  <DragHandle className="pt-2 pb-1 cursor-grab active:cursor-grabbing touch-none" />
                )}
                {children}
                {showCloseButton && (
                  <DialogPrimitive.Close
                    data-slot="dialog-close"
                    className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 end-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
                  >
                    <XIcon className="size-5" />
                    <span className="sr-only">Close</span>
                  </DialogPrimitive.Close>
                )}
                <AnimatePresence>
                  {isLoading && (
                    <motion.div
                      className="absolute inset-0 z-10 flex items-center justify-center rounded-t-2xl md:rounded-3xl bg-background/60 backdrop-blur-sm"
                      role="status"
                      aria-live="polite"
                      initial={LOADING_ANIMATION.initial}
                      animate={LOADING_ANIMATION.animate}
                      exit={LOADING_ANIMATION.exit}
                      transition={LOADING_ANIMATION.transition}
                    >
                      <LoadingSpinner color="primary" size="sm" removePadding />
                      <span className="sr-only">Loading</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </DialogPrimitive.Content>
          </div>
        )}
      </AnimatePresence>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-start', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end border-t border-border-default pt-4',
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-medium text-start', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-muted-foreground text-sm text-start', className)}
      {...props}
    />
  );
}

function useDialog() {
  const context = React.useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog must be used within a Dialog');
  }
  return context;
}

/**
 * A cancel button that automatically hides on mobile/sheet view.
 * On mobile, dialogs appear as bottom sheets which can be dismissed by swiping
 * or tapping outside, making an explicit cancel button redundant.
 */
function DialogCancelButton(
  props: React.ComponentProps<'button'> & {
    variant?: 'outline' | 'ghost';
  }
) {
  const context = React.useContext(DialogContext);
  const isMobile = context?.isMobile ?? false;

  if (isMobile) {
    return null;
  }

  const { variant = 'outline', className, ...buttonProps } = props;

  return (
    <DialogPrimitive.Close
      data-slot="dialog-cancel-button"
      className={cn(
        'flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border duration-100 py-2 px-4 text-sm h-9',
        variant === 'outline' &&
        'bg-background-base border-border-default active:bg-background-elevated hover:bg-background-surface',
        variant === 'ghost' &&
        'border-transparent hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary',
        className
      )}
      {...buttonProps}
    />
  );
}

export {
  Dialog,
  DialogCancelButton,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  useDialog
};
