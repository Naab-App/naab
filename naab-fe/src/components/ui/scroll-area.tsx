'use client';

import * as React from 'react';
import { ScrollArea as ScrollAreaPrimitive } from 'radix-ui';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';

function isScrollBarElement(
  child: React.ReactNode
): child is React.ReactElement<React.ComponentProps<typeof ScrollBar>> {
  return React.isValidElement(child) && child.type === ScrollBar;
}

function splitScrollAreaChildren(children: React.ReactNode) {
  const viewportChildren: React.ReactNode[] = [];
  const scrollBars: React.ReactElement[] = [];

  React.Children.forEach(children, (child) => {
    if (isScrollBarElement(child)) {
      scrollBars.push(child);
      return;
    }
    viewportChildren.push(child);
  });

  return { viewportChildren, scrollBars };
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

interface ScrollAreaProps extends React.ComponentProps<
  typeof ScrollAreaPrimitive.Root
> {
  hideScrollbar?: boolean;
}

function ScrollArea(props: ScrollAreaProps) {
  const direction = useDirection();
  const hideScrollbar = props.hideScrollbar ?? false;
  const { viewportChildren, scrollBars } = splitScrollAreaChildren(
    props.children
  );
  const hasCustomScrollBars = scrollBars.length > 0;
  const {
    className,
    children: _children,
    hideScrollbar: _hideScrollbar,
    ...scrollAreaProps
  } = props;

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn('relative overflow-hidden', className)}
      {...scrollAreaProps}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-ring/50 h-full w-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] overscroll-contain"
        style={{ direction }}
      >
        {viewportChildren}
      </ScrollAreaPrimitive.Viewport>
      {hasCustomScrollBars ? (
        scrollBars
      ) : (
        <ScrollBar
          className={cn(
            hideScrollbar && 'pointer-events-none opacity-0'
          )}
        />
      )}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

export { ScrollArea, ScrollBar };
