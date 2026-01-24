import * as React from 'react';

import { XIcon } from '@phosphor-icons/react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { type VariantProps, cva } from 'class-variance-authority';
import { AnimatePresence, motion } from 'framer-motion';

import { useMobileSidebarStore } from '@/stores/mobile-sidebar';
import { cn } from '@/utils/common';

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30
};

const getSheetAnimations = (side: 'top' | 'bottom' | 'left' | 'right') => {
  switch (side) {
    case 'bottom':
      return {
        initial: { y: '100%' },
        animate: { y: 0 },
        exit: { y: '100%' }
      };
    case 'top':
      return {
        initial: { y: '-100%' },
        animate: { y: 0 },
        exit: { y: '-100%' }
      };
    case 'left':
      return {
        initial: { x: '-100%' },
        animate: { x: 0 },
        exit: { x: '-100%' }
      };
    case 'right':
      return {
        initial: { x: '100%' },
        animate: { x: 0 },
        exit: { x: '100%' }
      };
  }
};

function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const closeSidebar = useMobileSidebarStore((state) => state.close);
  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (open) {
        closeSidebar();
      }
      props.onOpenChange?.(open);
    },
    [closeSidebar, props]
  );
  return <SheetPrimitive.Root {...props} onOpenChange={handleOpenChange} />;
}

const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      className={cn(
        'fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]',
        className
      )}
      {...props}
    />
  );
}

const sheetVariants = cva(
  'fixed z-50 gap-4 bg-background p-6 shadow-lg',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 border-b',
        bottom: 'inset-x-0 bottom-0 border-t',
        left: 'inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
        right: 'inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm'
      }
    },
    defaultVariants: {
      side: 'right'
    }
  }
);

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {
  showCloseButton?: boolean;
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(
  (
    { side = 'right', className, children, showCloseButton = true, ...props },
    ref
  ) => {
    const animations = getSheetAnimations(side ?? 'right');
    return (
      <SheetPortal forceMount>
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <SheetOverlay />
          </motion.div>
        </AnimatePresence>
        <SheetPrimitive.Content ref={ref} asChild {...props}>
          <motion.div
            className={cn(sheetVariants({ side }), className)}
            initial={animations.initial}
            animate={animations.animate}
            exit={animations.exit}
            transition={SPRING_TRANSITION}
          >
            {children}
            {showCloseButton && (
              <SheetPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary">
                <XIcon className="size-5" />
                <span className="sr-only">Close</span>
              </SheetPrimitive.Close>
            )}
          </motion.div>
        </SheetPrimitive.Content>
      </SheetPortal>
    );
  }
);
SheetContent.displayName = SheetPrimitive.Content.displayName;

function SheetHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col space-y-2 text-center sm:text-left',
        className
      )}
      {...props}
    />
  );
}

function SheetFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2',
        className
      )}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      className={cn('text-lg font-semibold text-foreground', className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger
};
