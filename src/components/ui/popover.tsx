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

type PopoverMode = 'popover' | 'drawer';
type PopoverContentProps = React.ComponentProps<
  typeof PopoverPrimitive.Content
>;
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
  const { onClick: onClickProp, ...triggerProps } = props;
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

  if (mode === 'drawer') {
    return <DrawerTrigger {...triggerProps} onClick={handleClick} />;
  }

  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      {...triggerProps}
      onClick={handleClick}
    />
  );
}

function PopoverContent(props: PopoverContentProps) {
  const {
    className,
    align = 'center',
    sideOffset = 4,
    collisionPadding = 16,
    children,
    onInteractOutside,
    onPointerDownOutside,
    onCloseAutoFocus,
    ...contentProps
  } = props;
  const mode = usePopoverMode();
  const inDrawer = useInDrawer();
  const direction = useDirection();
  const shouldContainOutsideInteractions = mode === 'popover' && inDrawer;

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
      >
        {children}
      </DrawerContent>
    );
  }

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        dir={direction}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        onCloseAutoFocus={handleCloseAutoFocus}
        onInteractOutside={handleInteractOutside}
        onPointerDownOutside={handlePointerDownOutside}
        className={cn(
          'bg-background-base text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 z-50 w-[calc(100vw-2rem)] sm:w-72 max-w-sm origin-(--radix-popover-content-transform-origin) rounded-xl border p-4 shadow-md outline-hidden',
          className
        )}
        {...contentProps}
      >
        {children}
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
  usePopoverMode
};
