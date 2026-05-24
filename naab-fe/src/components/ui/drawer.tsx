import * as React from 'react';
import { XIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';
import { Drawer as DrawerPrimitive } from 'vaul';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import type { DialogId } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';

const InDrawerContext = React.createContext(false);

const DEFAULT_DISMISS_DIALOGS_ON_OPEN: DialogId[] = ['mobileSidebar'];

const BOTTOM_DRAWER_VAUL_AFTER_STYLE =
  "[data-vaul-drawer][data-vaul-drawer-direction='bottom']::after{background-color:inherit;height:200vh}";

export function useInDrawer() {
  return React.useContext(InDrawerContext);
}

interface DrawerProps extends React.ComponentProps<typeof DrawerPrimitive.Root> {
  dismissDialogsOnOpen?: DialogId[];
}

function Drawer(props: DrawerProps) {
  const {
    dismissDialogsOnOpen = DEFAULT_DISMISS_DIALOGS_ON_OPEN,
    onOpenChange,
    ...rootProps
  } = props;
  const closeFn = useDialogsStore((state) => state.close);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && dismissDialogsOnOpen.length > 0) {
        for (const dialogId of dismissDialogsOnOpen) {
          closeFn(dialogId);
        }
      }

      onOpenChange?.(nextOpen);
    },
    [closeFn, dismissDialogsOnOpen, onOpenChange]
  );

  return (
    <DrawerPrimitive.Root {...rootProps} onOpenChange={handleOpenChange} />
  );
}

const DrawerTrigger = DrawerPrimitive.Trigger;
const DrawerPortal = DrawerPrimitive.Portal;
const DrawerClose = DrawerPrimitive.Close;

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
  const { className, ...handleProps } = props;

  return (
    <div
      data-slot="drawer-handle"
      className="flex shrink-0 items-center justify-center bg-inherit pt-3 pb-1.5"
    >
      <DrawerPrimitive.Handle
        className={cn('h-1.5 w-12 rounded-full bg-foreground/20', className)}
        {...handleProps}
      />
    </div>
  );
}

function DrawerAccessibilityAnnouncer(props: {
  title?: React.ReactNode;
  description?: React.ReactNode;
}) {
  if (props.title == null && props.description == null) {
    return null;
  }

  return (
    <>
      {props.title != null ? (
        <DrawerTitle className="sr-only">{props.title}</DrawerTitle>
      ) : null}
      {props.description != null || props.title != null ? (
        <DrawerDescription className="sr-only">
          {props.description ?? props.title}
        </DrawerDescription>
      ) : null}
    </>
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

  const { t } = useTranslation();
  const isBottomDrawer = side === 'bottom';
  const showDragHandle = showDragHandleProp ?? isBottomDrawer;
  const disableSwipe = disableSwipeProp ?? !isBottomDrawer;
  const [floatingLayerContainer, setFloatingLayerContainer] =
    React.useState<HTMLDivElement | null>(null);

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
        ref={ref}
        data-slot="drawer-content"
        data-vaul-no-drag={disableSwipe ? '' : undefined}
        className={cn(drawerVariants({ side, fitContent }), className)}
        {...primitiveContentProps}
        onCloseAutoFocus={handleCloseAutoFocus}
        onOpenAutoFocus={handleOpenAutoFocus}
      >
        {isBottomDrawer ? (
          <style>{BOTTOM_DRAWER_VAUL_AFTER_STYLE}</style>
        ) : null}
        {showCloseButton ? (
          <DrawerPrimitive.Close
            type="button"
            data-slot="drawer-close"
            className="ring-offset-background focus:ring-ring absolute top-4 end-4 z-30 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon className="size-5" />
            <span className="sr-only">{t('common.close')}</span>
          </DrawerPrimitive.Close>
        ) : null}
        <InDrawerContext.Provider value={true}>
          <FloatingLayerProvider container={floatingLayerContainer}>
            {showDragHandle && isBottomDrawer ? <DrawerHandle /> : null}
            <DrawerAccessibilityAnnouncer
              title={accessibilityTitle}
              description={accessibilityDescription}
            />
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
