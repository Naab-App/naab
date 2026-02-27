import type * as React from 'react';
import { ScrollArea as ScrollAreaPrimitive } from 'radix-ui';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';

interface ScrollAreaProps extends React.ComponentProps<
  typeof ScrollAreaPrimitive.Root
> {
  hideScrollbar?: boolean;
}

function ScrollArea(props: ScrollAreaProps) {
  const {
    className,
    children,
    hideScrollbar = false,
    ...scrollAreaProps
  } = props;

  const direction = useDirection();

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn('relative overflow-hidden', className)}
      {...scrollAreaProps}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-ring/50 h-full w-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1 overscroll-contain"
        style={{ direction }}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar
        className={hideScrollbar ? 'opacity-0 pointer-events-none' : undefined}
      />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

function ScrollBar(
  props: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
) {
  const { className, orientation = 'vertical', ...scrollBarProps } = props;

  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        'flex touch-none p-px transition-colors select-none',
        orientation === 'vertical' &&
          'h-full w-2.5 border-s border-s-transparent',
        orientation === 'horizontal' &&
          'h-2.5 flex-col border-t border-t-transparent',
        className
      )}
      {...scrollBarProps}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="bg-border relative flex-1 rounded-full"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
