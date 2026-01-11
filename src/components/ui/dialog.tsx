import * as React from 'react';

import { XIcon } from '@phosphor-icons/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { useOpenDialogsStore } from '@/stores/open-dialogs';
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

const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

type DialogContextValue = {
  open: boolean;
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
  const dialogIdRef = React.useRef(
    `dialog-${Math.random().toString(36).slice(2)}`
  );

  const open = isControlled ? openProp : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange]
  );

  // Close callback for the closeAll system
  const closeDialog = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  // Track open state in the global store
  React.useEffect(() => {
    const { register, unregister } = useOpenDialogsStore.getState();
    if (open) {
      register(dialogIdRef.current, closeDialog);
    } else {
      unregister(dialogIdRef.current);
    }
    return () => {
      unregister(dialogIdRef.current);
    };
  }, [open, closeDialog]);

  return (
    <DialogContext.Provider value={{ open, onEnterSubmit, isEnterDisabled }}>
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
  isLoading = false,
  style,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  isLoading?: boolean;
}) {
  const dialog = React.useContext(DialogContext);
  const open = dialog?.open ?? false;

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
                  'bg-background fixed top-[50%] left-[50%] grid w-full gap-6 rounded-3xl border p-6 shadow-lg',
                  className
                )}
                aria-busy={isLoading}
                style={{ x: '-50%', y: '-50%', ...style }}
                initial={CONTENT_ANIMATION.initial}
                animate={CONTENT_ANIMATION.animate}
                exit={CONTENT_ANIMATION.exit}
                transition={CONTENT_ANIMATION.transition}
              >
                {children}
                {showCloseButton && (
                  <DialogPrimitive.Close
                    data-slot="dialog-close"
                    className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 end-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
                  >
                    <XIcon className="size-5" />
                    <span className="sr-only">Close</span>
                  </DialogPrimitive.Close>
                )}
                <AnimatePresence>
                  {isLoading && (
                    <motion.div
                      className="absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-background/60 backdrop-blur-sm"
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
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end mt-3',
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

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger
};
