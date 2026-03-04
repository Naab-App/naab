import * as React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ContextMenu as ContextMenuPrimitive } from 'radix-ui';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  isDestructive?: boolean;
}

interface ContextMenuHighlightContextValue {
  highlightRect: HighlightRect | null;
  setHighlightRect: (rect: HighlightRect | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const ContextMenuHighlightContext =
  React.createContext<ContextMenuHighlightContextValue | null>(null);

function useContextMenuHighlight() {
  return React.useContext(ContextMenuHighlightContext);
}

function useContextMenuItemHighlight(destructive?: boolean) {
  const highlightContext = useContextMenuHighlight();
  const itemRef = useRef<HTMLDivElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!highlightContext || !itemRef.current) return;

    const container = highlightContext.containerRef.current;
    if (!container) return;

    const itemRect = itemRef.current.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    highlightContext.setHighlightRect({
      top: itemRect.top - containerRect.top + container.scrollTop,
      left: itemRect.left - containerRect.left + container.scrollLeft,
      width: itemRect.width,
      height: itemRect.height,
      isDestructive: destructive
    });
  }, [highlightContext, destructive]);

  return { itemRef, onMouseEnter };
}

function ContextMenu(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Root>
) {
  return (
    <ContextMenuPrimitive.Root
      data-slot="context-menu"
      dir={(document.documentElement.dir as 'ltr' | 'rtl') || undefined}
      {...props}
    />
  );
}

function ContextMenuTrigger(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Trigger>
) {
  return (
    <ContextMenuPrimitive.Trigger data-slot="context-menu-trigger" {...props} />
  );
}

function ContextMenuContent(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Content>
) {
  const {
    className,
    children,
    collisionPadding = 16,
    onCloseAutoFocus,
    ...contentProps
  } = props;
  const { isAbove } = useBreakpoint();
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

  return (
    <ContextMenuHighlightContext.Provider value={contextValue}>
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.Content
          data-slot="context-menu-content"
          collisionPadding={collisionPadding}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            onCloseAutoFocus?.(e);
          }}
          className={cn(
            'bg-background-base text-popover-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2 data-[state=open]:duration-200 data-[state=open]:ease-out z-50 min-w-52 origin-(--radix-context-menu-content-transform-origin) overflow-hidden rounded-xl border p-1 shadow-lg',
            className
          )}
          {...contentProps}
        >
          <div
            ref={containerRef}
            className="relative"
            onMouseLeave={() => setHighlightRect(null)}
          >
            <AnimatePresence>
              {highlightRect && isAbove('2xl') && (
                <motion.div
                  key="context-menu-highlight"
                  className={cn(
                    'pointer-events-none absolute z-0 rounded-lg transition-colors duration-200',
                    highlightRect.isDestructive
                      ? 'bg-destructive/10'
                      : 'bg-secondary'
                  )}
                  initial={false}
                  animate={{
                    x: highlightRect.left,
                    y: highlightRect.top,
                    width: highlightRect.width,
                    height: highlightRect.height,
                    opacity: 1
                  }}
                  exit={{ opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 25,
                    mass: 1,
                    opacity: { duration: 0.15 }
                  }}
                  style={{
                    top: 0,
                    left: 0
                  }}
                />
              )}
            </AnimatePresence>
            {children}
          </div>
        </ContextMenuPrimitive.Content>
      </ContextMenuPrimitive.Portal>
    </ContextMenuHighlightContext.Provider>
  );
}

function ContextMenuItem(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Item> & {
    destructive?: boolean;
    icon?: React.ReactNode;
  }
) {
  const {
    className,
    children,
    destructive,
    icon,
    onMouseEnter: onMouseEnterProp,
    ...itemProps
  } = props;
  const { itemRef, onMouseEnter } = useContextMenuItemHighlight(destructive);

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <ContextMenuPrimitive.Item
      ref={itemRef}
      data-slot="context-menu-item"
      className={cn(
        'group relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-hidden select-none transition-colors duration-200',
        'data-disabled:pointer-events-none data-disabled:opacity-50',
        destructive
          ? 'text-destructive focus:text-destructive'
          : 'text-foreground focus:text-accent-foreground',
        className
      )}
      onMouseEnter={handleMouseEnter}
      {...itemProps}
    >
      {icon && (
        <span
          className={cn(
            'flex size-4.5 shrink-0 items-center justify-center transition-colors duration-200 [&_svg]:size-4.5',
            destructive
              ? 'text-destructive'
              : 'text-muted-foreground group-data-highlighted:text-accent-foreground'
          )}
        >
          {icon}
        </span>
      )}
      <span className="flex-1">{children}</span>
    </ContextMenuPrimitive.Item>
  );
}

function ContextMenuSeparator(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Separator>
) {
  const { className, ...separatorProps } = props;

  return (
    <ContextMenuPrimitive.Separator
      data-slot="context-menu-separator"
      className={cn('bg-border -mx-1 my-1 h-px', className)}
      {...separatorProps}
    />
  );
}

function ContextMenuLabel(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Label>
) {
  const { className, ...labelProps } = props;

  return (
    <ContextMenuPrimitive.Label
      data-slot="context-menu-label"
      className={cn(
        'text-muted-foreground px-2.5 py-1.5 text-xs font-medium',
        className
      )}
      {...labelProps}
    />
  );
}

function ContextMenuGroup(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Group>
) {
  return (
    <ContextMenuPrimitive.Group data-slot="context-menu-group" {...props} />
  );
}

export {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger
};
