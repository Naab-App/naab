import * as React from 'react';
import { XIcon } from '@phosphor-icons/react';
import { Presence } from '@radix-ui/react-presence';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import { useDialogToastLayerRegistration } from '@/hooks/common/dialog-toast-layer-registration';
import { useDirection } from '@/hooks/common/direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import {
  getFirstOpenOverlayTextField,
  handleOpenOverlayAutoFocus
} from '@/utils/common/open-overlay-autofocus';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

const LOADING_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 }
};

const INSTANT_TRANSITION = { duration: 0 } as const;

const REDUCED_LOADING_ANIMATION = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: INSTANT_TRANSITION
};

interface DialogContextValue {
  dialogId: string;
  open: boolean;
  isMobile: boolean;
  disableAnimations: boolean;
  onClose: () => void;
  onEnterSubmit?: () => void;
  isEnterDisabled?: () => boolean;
}

const DialogContext = React.createContext<DialogContextValue | null>(null);

type DialogContentPrimitiveProps = React.ComponentProps<
  typeof DialogPrimitive.Content
>;

type DialogInteractOutsideEvent = Parameters<
  NonNullable<DialogContentPrimitiveProps['onInteractOutside']>
>[0];

type DialogPointerDownOutsideEvent = Parameters<
  NonNullable<DialogContentPrimitiveProps['onPointerDownOutside']>
>[0];

function isPortaledPopoverTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;

  return (
    target.closest('[data-dms-floating-overlay]') !== null ||
    target.closest('[data-variable-dropdown]') !== null ||
    target.closest('[data-slot="select-content"]') !== null ||
    target.closest('[data-radix-select-content]') !== null ||
    target.closest('[data-slot="select-content-mobile"]') !== null ||
    target.closest('[data-slot="popover-content"]') !== null
  );
}

function hasOpenPortaledPopover(container?: ParentNode | null) {
  const root = container ?? document;

  return (
    root.querySelector(
      '[data-dms-floating-overlay], [data-slot="menu-positioner"]'
    ) !== null
  );
}

function useDialogReducedMotion() {
  const systemReducedMotion = useReducedMotion();
  const appReduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );

  return !!(appReduceMotion || systemReducedMotion);
}

function Dialog(
  props: React.ComponentProps<typeof DialogPrimitive.Root> & {
    disableAnimations?: boolean;
    onEnterSubmit?: () => void;
    isEnterDisabled?: () => boolean;
  }
) {
  const {
    open: openProp,
    defaultOpen,
    onOpenChange,
    disableAnimations = false,
    onEnterSubmit,
    isEnterDisabled,
    ...rootProps
  } = props;
  const isControlled = openProp !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(
    defaultOpen ?? false
  );
  const reactId = React.useId();
  const dialogIdRef = React.useRef(`dialog-${reactId}`);
  const { isMobile } = useBreakpoint();

  const open = isControlled ? openProp : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (nextOpenParam: boolean | { open?: boolean }) => {
      const nextOpen =
        typeof nextOpenParam === 'boolean'
          ? nextOpenParam
          : typeof nextOpenParam === 'object' &&
              nextOpenParam !== null &&
              typeof nextOpenParam.open === 'boolean'
            ? nextOpenParam.open
            : Boolean(nextOpenParam);
      if (nextOpen && typeof document !== 'undefined') {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) {
          activeElement.blur();
        }
      }
      if (!isControlled) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange]
  );

  const closeDialog = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  useDialogToastLayerRegistration(open, dialogIdRef.current, closeDialog);

  return (
    <DialogContext.Provider
      value={{
        dialogId: dialogIdRef.current,
        open,
        isMobile,
        disableAnimations,
        onClose: closeDialog,
        onEnterSubmit,
        isEnterDisabled
      }}
    >
      <DialogPrimitive.Root
        data-slot="dialog"
        open={open}
        onOpenChange={handleOpenChange}
        {...rootProps}
        modal={false}
      />
    </DialogContext.Provider>
  );
}

function DialogTrigger(
  props: React.ComponentProps<typeof DialogPrimitive.Trigger>
) {
  const { ...triggerProps } = props;

  return (
    <DialogPrimitive.Trigger data-slot="dialog-trigger" {...triggerProps} />
  );
}

function DialogPortal(
  props: React.ComponentProps<typeof DialogPrimitive.Portal>
) {
  const { ...portalProps } = props;

  return <DialogPrimitive.Portal data-slot="dialog-portal" {...portalProps} />;
}

function DialogClose(
  props: React.ComponentProps<typeof DialogPrimitive.Close>
) {
  const { ...closeProps } = props;

  return <DialogPrimitive.Close data-slot="dialog-close" {...closeProps} />;
}

function DialogOverlay(props: React.ComponentProps<'div'>) {
  const { className, ...overlayProps } = props;
  const dialog = React.useContext(DialogContext);
  const open = dialog?.open ?? false;
  const disableAnimations = dialog?.disableAnimations ?? false;
  const dialogReducedMotion = useDialogReducedMotion();

  return (
    <Presence present={open}>
      <div
        data-slot="dialog-overlay"
        data-state={open ? 'open' : 'closed'}
        className={cn(
          'fixed inset-0 z-50 bg-black/40',
          !dialogReducedMotion && 'backdrop-blur-[2px]',
          !dialogReducedMotion &&
            !disableAnimations &&
            'data-[state=open]:animate-[dialog-overlay-enter_180ms_cubic-bezier(0.16,1,0.3,1)_both]',
          !dialogReducedMotion &&
            !disableAnimations &&
            'data-[state=closed]:animate-[dialog-overlay-exit_130ms_cubic-bezier(0.4,0,1,1)_both]',
          className
        )}
        {...overlayProps}
      />
    </Presence>
  );
}

function useFrozenChildren(children: React.ReactNode, open: boolean) {
  const frozenRef = React.useRef<React.ReactNode>(children);

  if (open) {
    frozenRef.current = children;
  }

  return open ? children : frozenRef.current;
}

function DialogContent(
  props: React.ComponentProps<typeof DialogPrimitive.Content> & {
    showCloseButton?: boolean;
    showDragHandle?: boolean;
    isLoading?: boolean;
  }
) {
  const {
    className,
    children,
    showCloseButton = true,
    showDragHandle,
    isLoading = false,
    style,
    onOpenAutoFocus,
    onCloseAutoFocus,
    onInteractOutside,
    onPointerDownOutside,
    ['aria-describedby']: ariaDescribedBy = undefined,
    ...contentProps
  } = props;
  const dialog = React.useContext(DialogContext);
  const dialogId = dialog?.dialogId ?? '';
  const open = dialog?.open ?? false;
  const disableAnimations = dialog?.disableAnimations ?? false;
  const onClose = dialog?.onClose ?? (() => {});
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const dialogReducedMotion = useDialogReducedMotion();
  const frozenChildren = useFrozenChildren(children, open);

  React.useEffect(() => {
    if (!open || isMobile) {
      return;
    }

    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevOverflow;
    };
  }, [open, isMobile]);

  const contentDomRef = React.useRef<HTMLDivElement | null>(null);
  const [floatingLayerContainer, setFloatingLayerContainer] =
    React.useState<HTMLDivElement | null>(null);

  const resolveDialogContentRoot = React.useCallback((): HTMLElement | null => {
    if (contentDomRef.current) {
      return contentDomRef.current;
    }

    if (dialogId) {
      const byId = document.querySelector<HTMLElement>(
        `[data-slot="dialog-content"][data-dms-dialog-open="true"][data-dialog-id="${CSS.escape(dialogId)}"]`
      );
      if (byId) {
        return byId;
      }
    }

    return document.querySelector<HTMLElement>(
      '[data-slot="dialog-content"][data-dms-dialog-open="true"]'
    );
  }, [dialogId]);

  const focusFirstDialogTextField = React.useCallback(() => {
    const root = resolveDialogContentRoot();
    if (!root) {
      return;
    }

    const first = getFirstOpenOverlayTextField(root);
    if (!first) {
      return;
    }

    first.focus({ preventScroll: true });
    scheduleSelectEndAfterControlledUpdate(first);
  }, [resolveDialogContentRoot]);

  React.useLayoutEffect(() => {
    if (!open || isMobile || !canAutoFocus()) {
      return;
    }

    focusFirstDialogTextField();
  }, [open, isMobile, focusFirstDialogTextField]);

  React.useEffect(() => {
    if (!open || isMobile || !canAutoFocus()) {
      return;
    }

    let cancelled = false;
    let innerRaf = 0;
    const outer = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }

        const root = resolveDialogContentRoot();
        if (!root) {
          return;
        }

        const first = getFirstOpenOverlayTextField(root);
        if (!first) {
          return;
        }

        if (document.activeElement !== first) {
          first.focus({ preventScroll: true });
          scheduleSelectEndAfterControlledUpdate(first);
        }
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(outer);
      cancelAnimationFrame(innerRaf);
    };
  }, [open, isMobile, resolveDialogContentRoot]);

  const loadingAnimation =
    dialogReducedMotion || disableAnimations
      ? REDUCED_LOADING_ANIMATION
      : LOADING_ANIMATION;

  useDialogSubmit({
    open,
    onSubmit: dialog?.onEnterSubmit,
    isDisabled: dialog?.isEnterDisabled
  });

  const handleOpenAutoFocus = React.useCallback(
    (event: Event) => {
      if (isMobile) {
        onOpenAutoFocus?.(event);
        if (event.defaultPrevented) {
          return;
        }

        event.preventDefault();

        return;
      }
      handleOpenOverlayAutoFocus(event, onOpenAutoFocus);
    },
    [isMobile, onOpenAutoFocus]
  );

  const handleInteractOutside = React.useCallback(
    (event: DialogInteractOutsideEvent) => {
      onInteractOutside?.(event);

      if (event.defaultPrevented) {
        return;
      }

      if (
        isPortaledPopoverTarget(event.target) ||
        hasOpenPortaledPopover(floatingLayerContainer)
      ) {
        event.preventDefault();
      }
    },
    [floatingLayerContainer, onInteractOutside]
  );

  const handlePointerDownOutside = React.useCallback(
    (event: DialogPointerDownOutsideEvent) => {
      onPointerDownOutside?.(event);

      if (event.defaultPrevented) {
        return;
      }

      if (
        isPortaledPopoverTarget(event.target) ||
        hasOpenPortaledPopover(floatingLayerContainer)
      ) {
        event.preventDefault();
      }
    },
    [floatingLayerContainer, onPointerDownOutside]
  );

  const handleCloseAutoFocus = React.useCallback(
    (event: Event) => {
      event.preventDefault();
      onCloseAutoFocus?.(event);
    },
    [onCloseAutoFocus]
  );

  if (isMobile) {
    const { ref: _drawerRef, ...drawerContentProps } = contentProps;

    return (
      <Drawer
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            onClose();
          }
        }}
      >
        <DrawerContent
          key={`${dialogId}-drawer-content`}
          data-slot="dialog-content"
          data-dms-dialog-open="true"
          side="bottom"
          className={cn(
            'max-h-[95dvh] gap-3.5 overflow-x-hidden p-0',
            className
          )}
          showCloseButton={showCloseButton}
          showDragHandle={showDragHandle}
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          onInteractOutside={handleInteractOutside}
          onPointerDownOutside={handlePointerDownOutside}
          aria-describedby={ariaDescribedBy}
          {...drawerContentProps}
        >
          {frozenChildren}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                className={cn(
                  'absolute inset-0 z-10 flex items-center justify-center rounded-t-2xl bg-background/60',
                  !dialogReducedMotion && 'backdrop-blur-sm'
                )}
                role="status"
                aria-live="polite"
                layout={false}
                initial={loadingAnimation.initial}
                animate={loadingAnimation.animate}
                exit={loadingAnimation.exit}
                transition={loadingAnimation.transition}
              >
                <LoadingSpinner color="primary" size="sm" removePadding />
                <span className="sr-only">Loading</span>
              </motion.div>
            )}
          </AnimatePresence>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={contentDomRef}
        data-slot="dialog-content"
        data-dialog-id={dialogId || undefined}
        data-dms-dialog-open={open ? 'true' : undefined}
        dir={direction}
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={handleCloseAutoFocus}
        onInteractOutside={handleInteractOutside}
        onPointerDownOutside={handlePointerDownOutside}
        aria-describedby={ariaDescribedBy}
        className={cn(
          'bg-background fixed z-50 flex min-h-0 w-full flex-col gap-6 overflow-x-hidden overflow-hidden border shadow-lg outline-none',
          'top-[50%] left-[50%] max-h-[85dvh] translate-x-[-50%] translate-y-[-50%] rounded-3xl',
          !dialogReducedMotion &&
            !disableAnimations &&
            'data-[state=open]:animate-[dialog-content-enter_220ms_cubic-bezier(0.16,1,0.3,1)_both]',
          !dialogReducedMotion &&
            !disableAnimations &&
            'data-[state=closed]:animate-[dialog-content-exit_150ms_cubic-bezier(0.4,0,1,1)_both]',
          className
        )}
        aria-busy={isLoading}
        style={style}
        {...contentProps}
      >
        <div
          ref={setFloatingLayerContainer}
          data-slot="dialog-floating-layer"
          className="pointer-events-none fixed inset-0 z-60"
        />
        <FloatingLayerProvider container={floatingLayerContainer}>
          {frozenChildren}
        </FloatingLayerProvider>
        {showCloseButton && (
          <DialogPrimitive.Close
            type="button"
            data-slot="dialog-close"
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 end-4 z-30 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon className="size-5" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              className={cn(
                'absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-background/60',
                !dialogReducedMotion && 'backdrop-blur-sm'
              )}
              role="status"
              aria-live="polite"
              layout={false}
              initial={loadingAnimation.initial}
              animate={loadingAnimation.animate}
              exit={loadingAnimation.exit}
              transition={loadingAnimation.transition}
            >
              <LoadingSpinner color="primary" size="sm" removePadding />
              <span className="sr-only">Loading</span>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader(props: React.ComponentProps<'div'>) {
  const { className, ...headerProps } = props;

  return (
    <div
      data-slot="dialog-header"
      className={cn(
        'bg-background z-20 shrink-0 sticky top-0 flex flex-col gap-2 text-center sm:text-start',
        className
      )}
      {...headerProps}
    />
  );
}

function DialogFooter(props: React.ComponentProps<'div'>) {
  const { className, ...footerProps } = props;

  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'bg-background z-20 shrink-0 sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border-default px-6 py-5 justify-center sm:flex-row sm:justify-center',
        className
      )}
      {...footerProps}
    />
  );
}

function DialogBody(props: React.ComponentProps<'div'>) {
  const { className, ...bodyProps } = props;

  return (
    <div
      data-slot="dialog-body"
      className={cn('flex-1 min-h-0 overflow-y-auto', className)}
      {...bodyProps}
    />
  );
}

function DialogTitle(
  props: React.ComponentProps<typeof DialogPrimitive.Title>
) {
  const { className, ...titleProps } = props;

  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        'min-w-0 truncate text-lg leading-normal font-medium text-start',
        className
      )}
      {...titleProps}
    />
  );
}

function DialogDescription(
  props: React.ComponentProps<typeof DialogPrimitive.Description>
) {
  const { className, ...descriptionProps } = props;

  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-muted-foreground text-sm text-start', className)}
      {...descriptionProps}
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
    layout?: 'default' | 'dialogAction' | 'grow';
  }
) {
  const context = React.useContext(DialogContext);
  const isMobile = context?.isMobile ?? false;

  if (isMobile) {
    return null;
  }

  const {
    variant = 'outline',
    layout = 'default',
    className,
    ...buttonProps
  } = props;

  const { ref: _ref, ...buttonPropsWithoutRef } = buttonProps;

  return (
    <DialogPrimitive.Close
      data-slot="dialog-cancel-button"
      className={cn(
        'flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border duration-100 py-2 px-4 text-sm h-9',
        (layout === 'dialogAction' || layout === 'grow') && 'min-w-18 flex-1',
        variant === 'outline' &&
          'bg-background-base border-border-default active:bg-background-elevated hover:bg-background-surface',
        variant === 'ghost' &&
          'border-transparent hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary',
        className
      )}
      {...buttonPropsWithoutRef}
    />
  );
}

export {
  Dialog,
  DialogBody,
  DialogCancelButton,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTrigger,
  DialogTitle,
  useDialog
};
