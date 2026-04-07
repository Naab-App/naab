import * as React from 'react';
import { XIcon } from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { Button } from '@/components/ui/button';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';
import { cn } from '@/utils/common/cn';

const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;
const SheetPortal = DialogPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    data-slot="sheet-overlay"
    className={cn(
      'fixed inset-0 z-110 bg-black/40 backdrop-blur-[2px]',
      'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    {...props}
  />
));
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName;

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: 'right' | 'left';
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  SheetContentProps
>(
  (
    {
      side = 'right',
      className,
      children,
      onOpenAutoFocus: userOnOpenAutoFocus,
      onCloseAutoFocus,
      ...props
    },
    ref
  ) => (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-slot="sheet-content"
        className={cn(
          'fixed z-110 flex min-h-0 flex-col bg-background shadow-lg outline-none',
          'data-[state=open]:animate-in data-[state=closed]:animate-out duration-300',
          side === 'right' &&
            'inset-y-0 right-0 h-full w-full max-w-2xl border-border-default border-s data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-2xl',
          side === 'left' &&
            'inset-y-0 left-0 h-full w-full max-w-2xl border-border-default border-e data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-2xl',
          className
        )}
        onOpenAutoFocus={(event) =>
          handleOpenOverlayAutoFocus(event, userOnOpenAutoFocus)
        }
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onCloseAutoFocus?.(event);
        }}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </SheetPortal>
  )
);
SheetContent.displayName = DialogPrimitive.Content.displayName;

function SheetHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...headerProps } = props;

  return (
    <div
      data-slot="sheet-header"
      className={cn(
        'flex shrink-0 flex-col gap-1 border-border-default border-b bg-background px-4 py-3 text-start sm:flex-row sm:items-center sm:justify-between sm:gap-4',
        className
      )}
      {...headerProps}
    />
  );
}

function SheetTitle(
  props: React.ComponentProps<typeof DialogPrimitive.Title>
) {
  const { className, ...titleProps } = props;

  return (
    <DialogPrimitive.Title
      className={cn('text-lg font-semibold text-foreground', className)}
      {...titleProps}
    />
  );
}

function SheetDescription(
  props: React.ComponentProps<typeof DialogPrimitive.Description>
) {
  const { className, ...descriptionProps } = props;

  return (
    <DialogPrimitive.Description
      className={cn('text-sm text-text-secondary', className)}
      {...descriptionProps}
    />
  );
}

function SheetBody(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...bodyProps } = props;

  return (
    <div
      data-slot="sheet-body"
      className={cn('flex min-h-0 flex-1 flex-col overflow-hidden', className)}
      {...bodyProps}
    />
  );
}

function SheetCloseButton(props: { 'aria-label': string }) {
  return (
    <SheetClose asChild>
      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        className="shrink-0 rounded-lg text-text-secondary hover:bg-background-elevated hover:text-text-primary"
        aria-label={props['aria-label']}
      >
        <XIcon className="size-5" weight="bold" />
      </Button>
    </SheetClose>
  );
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetCloseButton,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger
};
