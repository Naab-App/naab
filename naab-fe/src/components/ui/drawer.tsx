import * as React from 'react';
import { XIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Drawer as DrawerPrimitive } from 'vaul';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';

const InDrawerContext = React.createContext(false);

export function useInDrawer() {
  return React.useContext(InDrawerContext);
}

type DrawerSide = 'top' | 'bottom' | 'left' | 'right';

interface RgbaColor {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}

function parseRgbaColor(colorValue: string): RgbaColor | null {
  const channels = colorValue.match(/[\d.]+/g);

  if (!channels || channels.length < 3) {
    return null;
  }

  const red = Number(channels[0]);
  const green = Number(channels[1]);
  const blue = Number(channels[2]);
  const alpha = channels[3] !== undefined ? Number(channels[3]) : 1;

  if ([red, green, blue, alpha].some((value) => Number.isNaN(value))) {
    return null;
  }

  return { red, green, blue, alpha };
}

function findFirstOpaqueBackgroundNode(node: HTMLElement): HTMLElement | null {
  const queue = Array.from(node.children) as HTMLElement[];

  while (queue.length > 0) {
    const candidateNode = queue.shift();
    if (!candidateNode) {
      break;
    }

    const backgroundColor = parseRgbaColor(
      window.getComputedStyle(candidateNode).backgroundColor
    );

    if (backgroundColor && backgroundColor.alpha > 0.01) {
      return candidateNode;
    }

    queue.push(...(Array.from(candidateNode.children) as HTMLElement[]));
  }

  return null;
}

function Drawer(props: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  const closeFn = useDialogsStore((state) => state.close);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        closeFn('mobileSidebar');
      }

      props.onOpenChange?.(nextOpen);
    },
    [closeFn, props]
  );

  return <DrawerPrimitive.Root {...props} onOpenChange={handleOpenChange} />;
}

const DrawerTrigger = DrawerPrimitive.Trigger;
const DrawerPortal = DrawerPrimitive.Portal;

const DrawerClose = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Close>
>((props, ref) => {
  return <DrawerPrimitive.Close ref={ref} {...props} />;
});
DrawerClose.displayName = DrawerPrimitive.Close.displayName;

function DrawerOverlay(
  props: React.ComponentProps<typeof DrawerPrimitive.Overlay>
) {
  const { className, ...overlayProps } = props;

  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className
      )}
      {...overlayProps}
    />
  );
}

const drawerVariants = cva(
  'fixed z-50 flex min-h-0 flex-col gap-4 overflow-hidden bg-background p-6 shadow-lg outline-hidden',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 max-h-[95dvh] rounded-b-2xl border-b',
        bottom: 'inset-x-0 bottom-0 max-h-[95dvh] rounded-t-2xl border-t',
        left: 'inset-y-0 left-0 h-full w-3/4 border-e sm:max-w-sm',
        right: 'inset-y-0 right-0 h-full w-3/4 border-s sm:max-w-sm'
      },
      fitContent: {
        true: 'h-auto',
        false: ''
      }
    },
    compoundVariants: [
      {
        side: 'bottom',
        fitContent: true,
        className: 'max-h-[90dvh]'
      },
      {
        side: 'top',
        fitContent: true,
        className: 'max-h-[90dvh]'
      }
    ],
    defaultVariants: {
      side: 'bottom',
      fitContent: false
    }
  }
);

interface DrawerContentProps
  extends
    React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content>,
    VariantProps<typeof drawerVariants> {
  showCloseButton?: boolean;
  showDragHandle?: boolean;
  disableSwipe?: boolean;
  fitContent?: boolean;
  accessibilityTitle?: React.ReactNode;
  accessibilityDescription?: React.ReactNode;
}

function DrawerHandle(
  props: React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Handle>
) {
  const { className, style, ...handleProps } = props;

  return (
    <div
      data-slot="drawer-handle"
      className="flex shrink-0 items-center justify-center pt-3 pb-1.5"
      style={{
        backgroundColor: 'var(--drawer-handle-bg, var(--background))'
      }}
    >
      <DrawerPrimitive.Handle
        className={cn('h-1.5 w-12 rounded-full bg-foreground/20', className)}
        style={style}
        {...handleProps}
      />
    </div>
  );
}

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Content>,
  DrawerContentProps
>((contentProps, ref) => {
  const {
    side = 'bottom',
    className,
    children,
    showCloseButton = false,
    showDragHandle: showDragHandleProp,
    disableSwipe: disableSwipeProp,
    fitContent = false,
    accessibilityTitle,
    accessibilityDescription,
    onCloseAutoFocus,
    onOpenAutoFocus: userOnOpenAutoFocus,
    ...primitiveContentProps
  } = contentProps;

  const isBottomDrawer = side === 'bottom';
  const showDragHandle = showDragHandleProp ?? isBottomDrawer;
  const disableSwipe = disableSwipeProp ?? !isBottomDrawer;
  const contentRef =
    React.useRef<React.ElementRef<typeof DrawerPrimitive.Content>>(null);
  const [floatingLayerContainer, setFloatingLayerContainer] =
    React.useState<HTMLDivElement | null>(null);

  const hasExplicitBackgroundClass = React.useMemo(() => {
    if (!className) {
      return false;
    }

    return /(?:^|\s)bg-[^\s]+/.test(className);
  }, [className]);

  const setContentRef = React.useCallback(
    (node: React.ElementRef<typeof DrawerPrimitive.Content> | null) => {
      contentRef.current = node;

      if (typeof ref === 'function') {
        ref(node);

        return;
      }

      if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  const updateHandleBackground = React.useCallback(() => {
    const contentNode = contentRef.current;
    if (!contentNode) {
      return;
    }

    const sourceNode = hasExplicitBackgroundClass
      ? contentNode
      : (findFirstOpaqueBackgroundNode(contentNode) ?? contentNode);
    const sourceBackground = parseRgbaColor(
      window.getComputedStyle(sourceNode).backgroundColor
    );

    if (!sourceBackground || sourceBackground.alpha <= 0.01) {
      contentNode.style.removeProperty('--drawer-handle-bg');

      return;
    }

    contentNode.style.setProperty(
      '--drawer-handle-bg',
      `rgb(${sourceBackground.red} ${sourceBackground.green} ${sourceBackground.blue})`
    );
  }, [hasExplicitBackgroundClass]);

  React.useEffect(() => {
    if (!isBottomDrawer || !showDragHandle) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      updateHandleBackground();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isBottomDrawer, showDragHandle, updateHandleBackground]);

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

  return (
    <DrawerPortal>
      <DrawerOverlay />
      <div
        ref={setFloatingLayerContainer}
        data-slot="drawer-floating-layer"
        className="pointer-events-none fixed inset-0 z-60"
      />
      <DrawerPrimitive.Content
        ref={setContentRef}
        data-slot="drawer-content"
        data-vaul-no-drag={disableSwipe ? '' : undefined}
        className={cn(
          drawerVariants({ side: side as DrawerSide, fitContent }),
          className
        )}
        {...primitiveContentProps}
        onCloseAutoFocus={handleCloseAutoFocus}
        onOpenAutoFocus={handleOpenAutoFocus}
      >
        {isBottomDrawer && (
          <style>{`[data-vaul-drawer][data-vaul-drawer-direction='bottom']::after{background-color:inherit;height:200vh}`}</style>
        )}
        {showCloseButton && (
          <DrawerPrimitive.Close
            type="button"
            data-slot="drawer-close"
            className="ring-offset-background focus:ring-ring absolute top-4 end-4 z-30 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon className="size-5" />
            <span className="sr-only">Close</span>
          </DrawerPrimitive.Close>
        )}
        <InDrawerContext.Provider value={true}>
          <FloatingLayerProvider container={floatingLayerContainer}>
            {showDragHandle && isBottomDrawer && <DrawerHandle />}
            {accessibilityTitle != null ? (
              <DrawerTitle className="sr-only">
                {accessibilityTitle}
              </DrawerTitle>
            ) : null}
            {accessibilityDescription != null || accessibilityTitle != null ? (
              <DrawerDescription className="sr-only">
                {accessibilityDescription ?? accessibilityTitle}
              </DrawerDescription>
            ) : null}
            {children}
          </FloatingLayerProvider>
        </InDrawerContext.Provider>
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
});
DrawerContent.displayName = DrawerPrimitive.Content.displayName;

function DrawerHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...headerProps } = props;

  return (
    <div
      data-slot="drawer-header"
      className={cn(
        'bg-background sticky top-0 z-20 shrink-0 flex flex-col gap-2 text-center sm:text-start',
        className
      )}
      {...headerProps}
    />
  );
}

function DrawerFooter(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...footerProps } = props;

  return (
    <div
      data-slot="drawer-footer"
      className={cn(
        'bg-background sticky bottom-0 z-20 shrink-0 flex flex-col-reverse gap-2 border-t border-border-default px-6 py-5 justify-center sm:flex-row sm:justify-center',
        className
      )}
      {...footerProps}
    />
  );
}

function DrawerTitle(
  props: React.ComponentProps<typeof DrawerPrimitive.Title>
) {
  const { className, ...titleProps } = props;

  return (
    <DrawerPrimitive.Title
      className={cn('text-lg font-semibold text-foreground', className)}
      {...titleProps}
    />
  );
}

function DrawerDescription(
  props: React.ComponentProps<typeof DrawerPrimitive.Description>
) {
  const { className, ...descriptionProps } = props;

  return (
    <DrawerPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...descriptionProps}
    />
  );
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
};
