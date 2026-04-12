import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  useInDrawer
} from '@/components/ui/drawer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';

const SuppressFloatingOverlayMotionContext = React.createContext(false);

function useSuppressFloatingOverlayMotion() {
  return React.useContext(SuppressFloatingOverlayMotionContext);
}

type PopoverMode = 'popover' | 'drawer';
type PopoverContentProps = React.ComponentProps<
  typeof PopoverPrimitive.Content
> & {
  /**
   * Runs fade/slide enter on an inner wrapper so Radix / floating-ui
   * positioning `transform` on the content root does not cancel the animation
   * (common for wide panels).
   */
  nestedEnterAnimation?: boolean;
};
type PopoverOutsideInteractionEvent = Parameters<
  NonNullable<PopoverContentProps['onInteractOutside']>
>[0];

function stopOutsideInteractionPropagation(
  event: PopoverOutsideInteractionEvent
) {
  event.stopPropagation();
  event.detail?.originalEvent.stopPropagation();
  event.detail?.originalEvent.stopImmediatePropagation();
}

const PopoverModeContext = React.createContext<PopoverMode>('popover');

function usePopoverMode() {
  return React.useContext(PopoverModeContext);
}

interface PopoverOpenContextValue {
  openPopover: () => void;
  isOpen: boolean;
  openedByMouseDown: React.RefObject<boolean>;
}

const PopoverOpenContext = React.createContext<PopoverOpenContextValue | null>(
  null
);

function Popover(props: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  const { modal: modalProp, onOpenChange, ...rootProps } = props;
  const {
    open: controlledOpen,
    defaultOpen,
    children,
    ...restRootProps
  } = rootProps;
  const { isMobile } = useBreakpoint();
  const inDrawer = useInDrawer();
  const mode: PopoverMode = isMobile ? 'drawer' : 'popover';

  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false);
  const openedByMouseDown = React.useRef(false);
  const open = isControlled ? controlledOpen : internalOpen;

  const directSetOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange]
  );

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (openedByMouseDown.current) {
        openedByMouseDown.current = false;
        if (!nextOpen) {
          return;
        }
      }
      directSetOpen(nextOpen);
    },
    [directSetOpen]
  );

  const openPopover = React.useCallback(() => {
    directSetOpen(true);
  }, [directSetOpen]);

  const contextValue = React.useMemo(
    () => ({ openPopover, isOpen: open, openedByMouseDown }),
    [openPopover, open]
  );

  if (mode === 'drawer') {
    return (
      <PopoverOpenContext.Provider value={contextValue}>
        <PopoverModeContext.Provider value={mode}>
          <Drawer open={open} onOpenChange={handleOpenChange}>
            {children}
          </Drawer>
        </PopoverModeContext.Provider>
      </PopoverOpenContext.Provider>
    );
  }

  const modal = modalProp ?? inDrawer;

  return (
    <PopoverOpenContext.Provider value={contextValue}>
      <PopoverModeContext.Provider value={mode}>
        <PopoverPrimitive.Root
          data-slot="popover"
          modal={modal}
          open={open}
          onOpenChange={handleOpenChange}
          {...restRootProps}
        >
          {children}
        </PopoverPrimitive.Root>
      </PopoverModeContext.Provider>
    </PopoverOpenContext.Provider>
  );
}

function PopoverTrigger(
  props: React.ComponentProps<typeof PopoverPrimitive.Trigger>
) {
  const {
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    ...triggerProps
  } = props;
  const mode = usePopoverMode();
  const popoverOpenContext = React.useContext(PopoverOpenContext);
  const cleanupRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    return () => cleanupRef.current?.();
  }, []);

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event as never);
      if (event.button !== 0 || event.defaultPrevented) return;
      if (popoverOpenContext && !popoverOpenContext.isOpen) {
        popoverOpenContext.openedByMouseDown.current = true;
        popoverOpenContext.openPopover();
        event.preventDefault();

        cleanupRef.current?.();
        const resetOnPointerUp = () => {
          setTimeout(() => {
            popoverOpenContext.openedByMouseDown.current = false;
          }, 0);
          cleanupRef.current = null;
        };
        document.addEventListener('pointerup', resetOnPointerUp, {
          once: true
        });
        cleanupRef.current = () => {
          document.removeEventListener('pointerup', resetOnPointerUp);
        };
      }
    },
    [onClickProp, popoverOpenContext]
  );

  const handlePointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDownProp?.(event);
      if (event.defaultPrevented || triggerProps.disabled) {
        return;
      }
      hapticFromPointerEvent(event);
    },
    [onPointerDownProp, triggerProps.disabled]
  );

  if (mode === 'drawer') {
    return (
      <DrawerTrigger
        {...triggerProps}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      />
    );
  }

  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      {...triggerProps}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    />
  );
}

function PopoverContent(props: PopoverContentProps) {
  const {
    className,
    nestedEnterAnimation = false,
    align = 'center',
    sideOffset = 4,
    collisionPadding = 16,
    children,
    onInteractOutside,
    onPointerDownOutside,
    onCloseAutoFocus,
    onOpenAutoFocus: userOnOpenAutoFocus,
    ...contentProps
  } = props;
  const mode = usePopoverMode();
  const inDrawer = useInDrawer();
  const direction = useDirection();
  const shouldContainOutsideInteractions = mode === 'popover' && inDrawer;
  const suppressFloatingOverlayMotion = useSuppressFloatingOverlayMotion();

  const handleInteractOutside = React.useCallback<
    NonNullable<PopoverContentProps['onInteractOutside']>
  >(
    (event) => {
      onInteractOutside?.(event);

      if (shouldContainOutsideInteractions) {
        stopOutsideInteractionPropagation(event);
      }
    },
    [onInteractOutside, shouldContainOutsideInteractions]
  );

  const handlePointerDownOutside = React.useCallback<
    NonNullable<PopoverContentProps['onPointerDownOutside']>
  >(
    (event) => {
      onPointerDownOutside?.(event);

      if (shouldContainOutsideInteractions) {
        stopOutsideInteractionPropagation(event);
      }
    },
    [onPointerDownOutside, shouldContainOutsideInteractions]
  );

  const handleCloseAutoFocus = React.useCallback(
    (event: Event) => {
      event.preventDefault();
      onCloseAutoFocus?.(event);
    },
    [onCloseAutoFocus]
  );

  const handleOpenAutoFocus = React.useCallback(
    (event: Event) => {
      handleOpenOverlayAutoFocus(event, userOnOpenAutoFocus);
    },
    [userOnOpenAutoFocus]
  );

  if (mode === 'drawer') {
    return (
      <DrawerContent
        data-slot="popover-content"
        side="bottom"
        showCloseButton={false}
        className={cn(
          'max-h-[85dvh] !w-full !max-w-none overflow-y-auto p-0',
          className
        )}
        onCloseAutoFocus={handleCloseAutoFocus}
        onOpenAutoFocus={handleOpenAutoFocus}
      >
        {children}
      </DrawerContent>
    );
  }

  const surfaceMotionClassName = (() => {
    if (suppressFloatingOverlayMotion && !nestedEnterAnimation) {
      return '';
    }
    if (nestedEnterAnimation) {
      return 'data-[state=closed]:animate-out data-[state=closed]:fade-out-0';
    }

    return 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2';
  })();

  const defaultPopoverPanelClassName =
    'bg-background-base text-popover-foreground w-[calc(100vw-2rem)] sm:w-72 max-w-sm rounded-xl border p-4 shadow-md';

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-dms-floating-overlay=""
        data-slot="popover-content"
        dir={direction}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        onCloseAutoFocus={handleCloseAutoFocus}
        onInteractOutside={handleInteractOutside}
        onPointerDownOutside={handlePointerDownOutside}
        className={
          nestedEnterAnimation
            ? cn(
                'z-[60] w-max max-w-[calc(100vw-2rem)] origin-(--radix-popover-content-transform-origin) border-0 bg-transparent p-0 shadow-none rounded-none outline-hidden',
                surfaceMotionClassName
              )
            : cn(
                defaultPopoverPanelClassName,
                'z-[60] origin-(--radix-popover-content-transform-origin) outline-hidden',
                surfaceMotionClassName,
                className
              )
        }
        {...contentProps}
        onOpenAutoFocus={handleOpenAutoFocus}
      >
        {nestedEnterAnimation ? (
          <div
            className={cn(
              'animate-in fade-in-0 slide-in-from-top-2 duration-200 ease-out outline-hidden',
              defaultPopoverPanelClassName,
              className
            )}
          >
            <SuppressFloatingOverlayMotionContext.Provider value={true}>
              {children}
            </SuppressFloatingOverlayMotionContext.Provider>
          </div>
        ) : (
          children
        )}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}

function PopoverClose(
  props: React.ComponentProps<typeof PopoverPrimitive.Close>
) {
  const { ...closeProps } = props;
  const mode = usePopoverMode();

  if (mode === 'drawer') {
    const { ref: _ref, ...drawerCloseProps } = closeProps;

    return <DrawerClose {...drawerCloseProps} />;
  }

  return <PopoverPrimitive.Close data-slot="popover-close" {...closeProps} />;
}

function PopoverAnchor(
  props: React.ComponentProps<typeof PopoverPrimitive.Anchor>
) {
  const { ...anchorProps } = props;
  const mode = usePopoverMode();

  if (mode === 'drawer') {
    return null;
  }

  return (
    <PopoverPrimitive.Anchor data-slot="popover-anchor" {...anchorProps} />
  );
}

export {
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  usePopoverMode,
  useSuppressFloatingOverlayMotion
};
