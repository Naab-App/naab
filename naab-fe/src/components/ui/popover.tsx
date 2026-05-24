import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Popover as PopoverPrimitive } from 'radix-ui';
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
  useInDrawer
} from '@/components/ui/drawer';
import { useFloatingLayerContainer } from '@/components/ui/floating-layer';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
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
  nestedEnterAnimation?: boolean;
};
type PopoverOutsideInteractionEvent = Parameters<
  NonNullable<PopoverContentProps['onInteractOutside']>
>[0];

const DEFAULT_POPOVER_PANEL_CLASS_NAME =
  'bg-background-base text-popover-foreground w-[calc(100vw-2rem)] sm:w-72 max-w-sm rounded-xl border p-4 shadow-md';

function stopOutsideInteractionPropagation(
  event: PopoverOutsideInteractionEvent
) {
  event.stopPropagation();
  event.detail?.originalEvent.stopPropagation();
  event.detail?.originalEvent.stopImmediatePropagation();
}

function bindOutsideInteractionHandler(
  userHandler: PopoverContentProps['onInteractOutside'] | undefined,
  shouldContainOutsideInteractions: boolean
) {
  return (event: PopoverOutsideInteractionEvent) => {
    userHandler?.(event);
    if (shouldContainOutsideInteractions) {
      stopOutsideInteractionPropagation(event);
    }
  };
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

function PopoverProviders(props: {
  mode: PopoverMode;
  contextValue: PopoverOpenContextValue;
  children: React.ReactNode;
}) {
  return (
    <PopoverOpenContext.Provider value={props.contextValue}>
      <PopoverModeContext.Provider value={props.mode}>
        {props.children}
      </PopoverModeContext.Provider>
    </PopoverOpenContext.Provider>
  );
}

function getPopoverSurfaceMotionClassName(
  suppressFloatingOverlayMotion: boolean,
  nestedEnterAnimation: boolean
): string {
  if (suppressFloatingOverlayMotion && !nestedEnterAnimation) {
    return '';
  }

  if (nestedEnterAnimation) {
    return 'data-[state=closed]:animate-out data-[state=closed]:fade-out-0';
  }

  return 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2';
}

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

  const contextValue = React.useMemo(
    () => ({
      openPopover: () => directSetOpen(true),
      isOpen: open,
      openedByMouseDown
    }),
    [directSetOpen, open]
  );

  if (mode === 'drawer') {
    return (
      <PopoverProviders mode={mode} contextValue={contextValue}>
        <Drawer open={open} onOpenChange={handleOpenChange}>
          {children}
        </Drawer>
      </PopoverProviders>
    );
  }

  return (
    <PopoverProviders mode={mode} contextValue={contextValue}>
      <PopoverPrimitive.Root
        data-slot="popover"
        modal={modalProp ?? inDrawer}
        open={open}
        onOpenChange={handleOpenChange}
        {...restRootProps}
      >
        {children}
      </PopoverPrimitive.Root>
    </PopoverProviders>
  );
}

function PopoverTrigger(
  props: React.ComponentProps<typeof PopoverPrimitive.Trigger>
) {
  const { onPointerDown: onPointerDownProp, ...triggerProps } = props;
  const mode = usePopoverMode();
  const popoverOpenContext = React.useContext(PopoverOpenContext);
  const pointerUpCleanupRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => () => pointerUpCleanupRef.current?.(), []);

  const handlePointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDownProp?.(event);
      if (event.defaultPrevented || triggerProps.disabled || event.button !== 0) {
        return;
      }
      hapticFromPointerEvent(event);
      if (!popoverOpenContext || popoverOpenContext.isOpen) {
        return;
      }

      popoverOpenContext.openedByMouseDown.current = true;
      popoverOpenContext.openPopover();

      pointerUpCleanupRef.current?.();
      const resetOnPointerUp = () => {
        setTimeout(() => {
          popoverOpenContext.openedByMouseDown.current = false;
        }, 0);
        pointerUpCleanupRef.current = null;
      };
      document.addEventListener('pointerup', resetOnPointerUp, { once: true });
      pointerUpCleanupRef.current = () => {
        document.removeEventListener('pointerup', resetOnPointerUp);
      };
    },
    [onPointerDownProp, popoverOpenContext, triggerProps.disabled]
  );

  const Trigger = mode === 'drawer' ? DrawerTrigger : PopoverPrimitive.Trigger;
  const triggerSlotProps =
    mode === 'drawer'
      ? {}
      : { 'data-slot': 'popover-trigger' as const };

  return (
    <Trigger
      {...triggerProps}
      {...triggerSlotProps}
      onPointerDown={handlePointerDown}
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
  const floatingLayerContainer = useFloatingLayerContainer();
  const shouldContainOutsideInteractions = mode === 'popover' && inDrawer;
  const suppressFloatingOverlayMotion = useSuppressFloatingOverlayMotion();
  const { t } = useTranslation();

  const handleInteractOutside = React.useCallback(
    bindOutsideInteractionHandler(
      onInteractOutside,
      shouldContainOutsideInteractions
    ),
    [onInteractOutside, shouldContainOutsideInteractions]
  );

  const handlePointerDownOutside = React.useCallback(
    bindOutsideInteractionHandler(
      onPointerDownOutside,
      shouldContainOutsideInteractions
    ),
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
        accessibilityTitle={t('common.drawerAccessibility.popoverTitle')}
        accessibilityDescription={t(
          'common.drawerAccessibility.popoverDescription'
        )}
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

  const surfaceMotionClassName = getPopoverSurfaceMotionClassName(
    suppressFloatingOverlayMotion,
    nestedEnterAnimation
  );

  return (
    <PopoverPrimitive.Portal container={floatingLayerContainer ?? undefined}>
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
                'pointer-events-auto z-[70] w-max max-w-[calc(100vw-2rem)] origin-(--radix-popover-content-transform-origin) border-0 bg-transparent p-0 shadow-none rounded-none outline-hidden',
                surfaceMotionClassName
              )
            : cn(
                DEFAULT_POPOVER_PANEL_CLASS_NAME,
                'pointer-events-auto z-[70] origin-(--radix-popover-content-transform-origin) outline-hidden',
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
              DEFAULT_POPOVER_PANEL_CLASS_NAME,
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

function PopoverAnchor(
  props: React.ComponentProps<typeof PopoverPrimitive.Anchor>
) {
  const mode = usePopoverMode();

  if (mode === 'drawer') {
    return null;
  }

  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
  useSuppressFloatingOverlayMotion
};
