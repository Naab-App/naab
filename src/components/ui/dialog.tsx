import * as React from 'react';

import { XIcon } from '@phosphor-icons/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { SheetContent, SheetContext } from '@/components/ui/sheet';
import { useBreakpoint, useDirection } from '@/hooks/common';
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

const CONTENT_ANIMATION_DESKTOP = {
  initial: { opacity: 0, scale: 0.99, x: '-50%', y: '-50%' },
  animate: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
  exit: { opacity: 0, scale: 0.95, x: '-50%', y: '-50%' },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

type DialogContextValue = {
  dialogId: string;
  open: boolean;
  isMobile: boolean;
  onClose: () => void;
  onEnterSubmit?: () => void;
  isEnterDisabled?: () => boolean;
};

const DialogContext = React.createContext<DialogContextValue | null>(null);

const INPUT_AUTOFOCUS_SELECTOR = 'input:not([type="hidden"]), textarea';

const getFirstFocusableInput = (container: HTMLElement) => {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(INPUT_AUTOFOCUS_SELECTOR)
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
      value={{
        dialogId: dialogIdRef.current,
        open,
        isMobile,
        onClose: closeDialog,
        onEnterSubmit,
        isEnterDisabled
      }}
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
          'fixed inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto backface-hidden [-webkit-backface-visibility:hidden]',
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
  const dialogId = dialog?.dialogId ?? '';
  const open = dialog?.open ?? false;
  const onClose = dialog?.onClose ?? (() => { });
  const { isMobile, isTablet } = useBreakpoint();
  const direction = useDirection();
  const shouldAutoFocus = !isMobile && !isTablet;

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

      event.preventDefault();

      if (!shouldAutoFocus) {
        return;
      }

      const firstInput = getFirstFocusableInput(content);

      if (firstInput) {
        firstInput.focus({ preventScroll: true });
      }
    },
    [onOpenAutoFocus, shouldAutoFocus]
  );

  if (isMobile) {
    return (
      <SheetContext.Provider value={{ sheetId: dialogId, open, onClose }}>
        <SheetContent
          key={dialogId}
          data-slot="dialog-content"
          data-dms-dialog-open="true"
          side="bottom"
          className={cn(
            'grid gap-3.5 p-0 max-h-[95dvh] overflow-y-auto',
            className
          )}
          showCloseButton={showCloseButton}
          onOpenAutoFocus={handleOpenAutoFocus}
          {...props}
        >
          {children}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                className="absolute inset-0 z-10 flex items-center justify-center rounded-t-2xl bg-background/60 backdrop-blur-sm"
                role="status"
                aria-live="polite"
                layout={false}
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
        </SheetContent>
      </SheetContext.Provider>
    );
  }

  return (
    <DialogPortal>
      <AnimatePresence>
        {open && (
          <div
            key={dialogId}
            className="fixed inset-0 z-50 pointer-events-none"
            dir={direction}
          >
            <DialogOverlay />
            <DialogPrimitive.Content
              forceMount
              asChild
              onOpenAutoFocus={handleOpenAutoFocus}
              {...props}
            >
              <motion.div
                data-slot="dialog-content"
                data-dms-dialog-open="true"
                layout={false}
                className={cn(
                  'bg-background fixed pointer-events-auto grid w-full gap-6 border shadow-lg',
                  'inset-auto top-[50%] left-[50%] rounded-3xl max-h-[85dvh]',
                  className
                )}
                aria-busy={isLoading}
                style={style}
                initial={CONTENT_ANIMATION_DESKTOP.initial}
                animate={CONTENT_ANIMATION_DESKTOP.animate}
                exit={CONTENT_ANIMATION_DESKTOP.exit}
                transition={CONTENT_ANIMATION_DESKTOP.transition}
              >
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
                      className="absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-background/60 backdrop-blur-sm"
                      role="status"
                      aria-live="polite"
                      layout={false}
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
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-center border-t border-border-default',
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
      className={cn('text-lg leading-normal font-medium text-start', className)}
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
