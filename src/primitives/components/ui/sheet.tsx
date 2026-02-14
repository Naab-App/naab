import * as React from 'react';
import { XIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { useSwipeToDismiss } from '@/hooks/common/use-swipe-to-dismiss';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const CONTENT_ANIMATIONS = {
  top: {
    initial: { y: '-100%' },
    animate: { y: 0 },
    exit: { y: '-100%' },
    transition: { duration: 0.2, ease: 'easeOut' as const }
  },
  bottom: {
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '100%' },
    transition: { duration: 0.2, ease: 'easeOut' as const }
  },
  left: {
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
    transition: { duration: 0.2, ease: 'easeOut' as const }
  },
  right: {
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '100%' },
    transition: { duration: 0.2, ease: 'easeOut' as const }
  }
};

interface SheetContextValue {
  sheetId: string;
  open: boolean;
  onClose: () => void;
}

const SheetContext = React.createContext<SheetContextValue | null>(null);

function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const closeFn = useDialogsStore((state) => state.close);
  const reactId = React.useId();
  const sheetIdRef = React.useRef(`sheet-${reactId}`);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(
    props.defaultOpen ?? false
  );
  const isControlled = props.open !== undefined;
  const open = isControlled ? props.open : uncontrolledOpen;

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
      if (nextOpen) {
        closeFn('mobileSidebar');
      }
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      props.onOpenChange?.(nextOpen);
    },
    [closeFn, isControlled, props]
  );

  const handleClose = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  return (
    <SheetContext.Provider
      value={{
        sheetId: sheetIdRef.current,
        open: open ?? false,
        onClose: handleClose
      }}
    >
      <SheetPrimitive.Root
        {...props}
        open={open}
        onOpenChange={handleOpenChange}
      />
    </SheetContext.Provider>
  );
}

const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Close>
>((props, ref) => {
  const context = React.useContext(SheetContext);
  const { onClick, ...restProps } = props;

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented) {
        context?.onClose();
      }
    },
    [context, onClick]
  );

  return (
    <SheetPrimitive.Close ref={ref} onClick={handleClick} {...restProps} />
  );
});
SheetClose.displayName = SheetPrimitive.Close.displayName;
const SheetPortal = SheetPrimitive.Portal;

function SheetOverlay(
  props: React.ComponentProps<typeof SheetPrimitive.Overlay>
) {
  const { className, ...overlayProps } = props;

  return (
    <SheetPrimitive.Overlay forceMount asChild {...overlayProps}>
      <motion.div
        className={cn(
          'fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]',
          className
        )}
        initial={OVERLAY_ANIMATION.initial}
        animate={OVERLAY_ANIMATION.animate}
        exit={OVERLAY_ANIMATION.exit}
        transition={OVERLAY_ANIMATION.transition}
      />
    </SheetPrimitive.Overlay>
  );
}

const sheetVariants = cva(
  'fixed z-50 flex min-h-0 flex-col gap-4 overflow-y-auto bg-background p-6 shadow-lg',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 max-h-[95dvh] border-b',
        bottom: 'inset-x-0 bottom-0 max-h-[95dvh] rounded-t-2xl border-t',
        left: 'inset-y-0 left-0 h-full w-3/4 border-e sm:max-w-sm',
        right: 'inset-y-0 right-0 h-full w-3/4 border-s sm:max-w-sm'
      }
    },
    defaultVariants: {
      side: 'right'
    }
  }
);

interface SheetContentProps
  extends
    React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {
  showCloseButton?: boolean;
  showDragHandle?: boolean;
  disableSwipe?: boolean;
}

const SWIPE_DIRECTION_MAP = {
  top: 'up',
  bottom: 'down',
  left: 'left',
  right: 'right'
} as const;

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>((contentProps, ref) => {
  const {
    side = 'right',
    className,
    children,
    showCloseButton = true,
    showDragHandle,
    disableSwipe = true,
    ...primitiveContentProps
  } = contentProps;

  const context = React.useContext(SheetContext);
  const sheetId = context?.sheetId ?? '';
  const open = context?.open ?? false;
  const onClose = context?.onClose ?? (() => {});
  const animation = CONTENT_ANIMATIONS[side ?? 'right'];

  const swipeDirection = SWIPE_DIRECTION_MAP[side ?? 'right'];
  const isVertical = side === 'top' || side === 'bottom';
  const motionValue = useMotionValue(0);

  const { dragProps } = useSwipeToDismiss({
    direction: swipeDirection,
    onDismiss: onClose
  });

  return (
    <SheetPortal forceMount>
      <AnimatePresence>
        {open && (
          <React.Fragment key={sheetId}>
            <SheetOverlay />
            <SheetPrimitive.Content
              ref={ref}
              forceMount
              asChild
              {...primitiveContentProps}
            >
              <motion.div
                className={cn(sheetVariants({ side }), className)}
                layout={false}
                initial={animation.initial}
                animate={animation.animate}
                exit={animation.exit}
                transition={animation.transition}
                style={
                  disableSwipe
                    ? undefined
                    : isVertical
                      ? { y: motionValue }
                      : { x: motionValue }
                }
                {...(disableSwipe ? {} : dragProps)}
              >
                {showDragHandle && side === 'bottom' && (
                  <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-border-default/80" />
                )}
                {children}
                {showCloseButton && (
                  <SheetClose
                    type="button"
                    className="absolute end-4 top-4 z-30 rounded-sm opacity-70 ring-offset-background hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary"
                  >
                    <XIcon className="size-5" />
                    <span className="sr-only">Close</span>
                  </SheetClose>
                )}
              </motion.div>
            </SheetPrimitive.Content>
          </React.Fragment>
        )}
      </AnimatePresence>
    </SheetPortal>
  );
});
SheetContent.displayName = SheetPrimitive.Content.displayName;

function SheetHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...headerProps } = props;

  return (
    <div
      data-slot="sheet-header"
      className={cn(
        'bg-background sticky top-0 z-20 shrink-0 flex flex-col gap-2 text-center sm:text-start',
        className
      )}
      {...headerProps}
    />
  );
}

function SheetFooter(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...footerProps } = props;

  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        'bg-background sticky bottom-0 z-20 shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-x-2',
        className
      )}
      {...footerProps}
    />
  );
}

function SheetTitle(props: React.ComponentProps<typeof SheetPrimitive.Title>) {
  const { className, ...titleProps } = props;

  return (
    <SheetPrimitive.Title
      className={cn('text-lg font-semibold text-foreground', className)}
      {...titleProps}
    />
  );
}

function SheetDescription(
  props: React.ComponentProps<typeof SheetPrimitive.Description>
) {
  const { className, ...descriptionProps } = props;

  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...descriptionProps}
    />
  );
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetContext,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger
};
