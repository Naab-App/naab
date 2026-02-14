import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger
} from '@/components/ui/sheet';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

type PopoverMode = 'popover' | 'sheet';

const PopoverModeContext = React.createContext<PopoverMode>('popover');

function usePopoverMode() {
  return React.useContext(PopoverModeContext);
}

function Popover(props: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  const { isMobile } = useBreakpoint();
  const mode: PopoverMode = isMobile ? 'sheet' : 'popover';
  const handleSheetOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      props.onOpenChange?.(nextOpen);
    },
    [props]
  );

  if (mode === 'sheet') {
    return (
      <PopoverModeContext.Provider value={mode}>
        <Sheet
          modal={false}
          open={props.open}
          defaultOpen={props.defaultOpen}
          onOpenChange={handleSheetOpenChange}
        >
          {props.children}
        </Sheet>
      </PopoverModeContext.Provider>
    );
  }

  return (
    <PopoverModeContext.Provider value={mode}>
      <PopoverPrimitive.Root data-slot="popover" {...props} />
    </PopoverModeContext.Provider>
  );
}

function PopoverTrigger(
  props: React.ComponentProps<typeof PopoverPrimitive.Trigger>
) {
  const { ...triggerProps } = props;
  const mode = usePopoverMode();

  if (mode === 'sheet') {
    return <SheetTrigger {...triggerProps} />;
  }

  return (
    <PopoverPrimitive.Trigger data-slot="popover-trigger" {...triggerProps} />
  );
}

function PopoverContent(
  props: React.ComponentProps<typeof PopoverPrimitive.Content> & {
    showMobileCloseButton?: boolean;
  }
) {
  const {
    className,
    align = 'center',
    sideOffset = 4,
    showMobileCloseButton = true,
    children,
    ...contentProps
  } = props;
  const mode = usePopoverMode();

  if (mode === 'sheet') {
    return (
      <SheetContent
        data-slot="popover-content"
        side="bottom"
        className={cn('max-h-[85dvh] overflow-y-auto p-0', className)}
        showCloseButton={showMobileCloseButton}
      >
        {children}
      </SheetContent>
    );
  }

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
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

  if (mode === 'sheet') {
    const { ref: _ref, ...sheetCloseProps } = closeProps;

    return <SheetClose {...sheetCloseProps} />;
  }

  return <PopoverPrimitive.Close data-slot="popover-close" {...closeProps} />;
}

function PopoverAnchor(
  props: React.ComponentProps<typeof PopoverPrimitive.Anchor>
) {
  const { ...anchorProps } = props;
  const mode = usePopoverMode();

  if (mode === 'sheet') {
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
