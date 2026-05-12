import * as React from 'react';
import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { ContextMenu as ContextMenuPrimitive } from 'radix-ui';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  type FloatingSlabVariant,
  getFloatingSlabLayout,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';
import { waitForWarmupSlot } from '@/utils/core/warmup-slot';

interface ContextMenuHighlightContextValue {
  slab: FloatingSlabState | null;
  setSlab: (state: FloatingSlabState | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

interface ContextMenuDeferredMountContextValue {
  isOpen: boolean;
  warmMountReady: boolean;
}

const CONTEXT_MENU_WARM_MOUNT_DELAY_MS = 400;
const CONTEXT_MENU_WARM_MOUNT_IDLE_TIMEOUT_MS = 1500;

const ContextMenuHighlightContext =
  React.createContext<ContextMenuHighlightContextValue | null>(null);
const ContextMenuDeferredMountContext =
  React.createContext<ContextMenuDeferredMountContextValue | null>(null);

function useContextMenuWarmMountReady() {
  const [warmMountReady, setWarmMountReady] = useState(false);

  React.useEffect(() => {
    let isActive = true;

    const warmMountDelayId = globalThis.setTimeout(() => {
      void waitForWarmupSlot(CONTEXT_MENU_WARM_MOUNT_IDLE_TIMEOUT_MS).then(
        () => {
          if (!isActive) {
            return;
          }

          React.startTransition(() => setWarmMountReady(true));
        }
      );
    }, CONTEXT_MENU_WARM_MOUNT_DELAY_MS);

    return () => {
      isActive = false;
      globalThis.clearTimeout(warmMountDelayId);
    };
  }, []);

  return warmMountReady;
}

function useContextMenuHighlight() {
  return React.useContext(ContextMenuHighlightContext);
}

function useContextMenuItemHighlight(
  itemKey: string,
  variant: FloatingSlabVariant = 'default'
) {
  const highlightContext = useContextMenuHighlight();
  const itemRef = useRef<HTMLDivElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!highlightContext || !itemRef.current) return;

    const container = highlightContext.containerRef.current;
    if (!container) return;

    highlightContext.setSlab({
      layout: getFloatingSlabLayout(itemRef.current, container),
      itemKey: String(itemKey),
      variant
    });
  }, [highlightContext, itemKey, variant]);

  return { itemRef, onMouseEnter };
}

function isContextMenuContentElement(
  child: React.ReactNode
): child is React.ReactElement<
  React.ComponentProps<typeof ContextMenuPrimitive.Content>
> {
  return React.isValidElement(child) && child.type === ContextMenuContent;
}

function isContextMenuTriggerElement(
  child: React.ReactNode
): child is React.ReactElement<
  React.ComponentProps<typeof ContextMenuPrimitive.Trigger>
> {
  return React.isValidElement(child) && child.type === ContextMenuTrigger;
}

function renderContextMenuChildren(
  children: React.ReactNode,
  shouldRenderContent: boolean
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (isContextMenuContentElement(child)) {
      return shouldRenderContent || child.props.forceMount ? child : null;
    }

    if (
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
    ) {
      return React.cloneElement(
        child,
        undefined,
        renderContextMenuChildren(child.props.children, shouldRenderContent)
      );
    }

    return child;
  });
}

function renderContextMenuTriggerFallback(
  children: React.ReactNode
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (isContextMenuTriggerElement(child)) {
      return child.props.children;
    }

    if (
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
    ) {
      return React.cloneElement(
        child,
        undefined,
        renderContextMenuTriggerFallback(child.props.children)
      );
    }

    return null;
  });
}

function ContextMenu(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Root>
) {
  const { children, onOpenChange, ...rootProps } = props;
  const [isOpen, setIsOpen] = useState(false);
  const contextMenuWarmMountReady = useContextMenuWarmMountReady();
  const triggerFallbackChildren = useMemo(
    () => renderContextMenuTriggerFallback(children),
    [children]
  );
  const shouldRenderContent = isOpen || contextMenuWarmMountReady;
  const renderedChildren = useMemo(
    () => renderContextMenuChildren(children, shouldRenderContent),
    [children, shouldRenderContent]
  );
  const deferredMountContextValue = useMemo(
    () => ({ isOpen, warmMountReady: contextMenuWarmMountReady }),
    [isOpen, contextMenuWarmMountReady]
  );
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [onOpenChange]
  );

  if (!contextMenuWarmMountReady) {
    return <>{triggerFallbackChildren}</>;
  }

  return (
    <ContextMenuDeferredMountContext.Provider value={deferredMountContextValue}>
      <ContextMenuPrimitive.Root
        data-slot="context-menu"
        dir={(document.documentElement.dir as 'ltr' | 'rtl') || undefined}
        onOpenChange={handleOpenChange}
        {...rootProps}
      >
        {renderedChildren}
      </ContextMenuPrimitive.Root>
    </ContextMenuDeferredMountContext.Provider>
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
  const deferredMountContext = React.useContext(
    ContextMenuDeferredMountContext
  );
  const forceMount = props.forceMount ?? false;
  const shouldRender =
    forceMount ||
    !deferredMountContext ||
    deferredMountContext.isOpen ||
    deferredMountContext.warmMountReady;

  if (!shouldRender) {
    return null;
  }

  return <MountedContextMenuContent {...props} />;
}

function MountedContextMenuContent(
  props: React.ComponentProps<typeof ContextMenuPrimitive.Content>
) {
  const {
    className,
    children,
    collisionPadding = 16,
    onCloseAutoFocus,
    ...contentProps
  } = props;
  const touchScreen = useTouchScreen();
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = useMemo(() => ({ slab, setSlab, containerRef }), [slab]);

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
            onMouseLeave={() => setSlab(null)}
          >
            <FloatingListSlabLayer
              motionKey="context-menu-highlight"
              roundedClassName="rounded-lg"
              show={!touchScreen.hasTouchCapability}
              slab={slab}
            />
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
    disabled,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    ...itemProps
  } = props;
  const itemKey = useId();
  const ctx = useContextMenuHighlight();
  const { itemRef, onMouseEnter } = useContextMenuItemHighlight(
    itemKey,
    destructive ? 'destructive' : 'default'
  );
  const isUnderSlab = isSlabOverItem(ctx?.slab, itemKey);

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <ContextMenuPrimitive.Item
      ref={itemRef}
      data-slot="context-menu-item"
      className={cn(
        'group relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-hidden select-none transition-colors duration-200 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit',
        'data-disabled:pointer-events-none data-disabled:opacity-50',
        destructive
          ? 'text-destructive data-[highlighted]:text-destructive focus:text-destructive'
          : 'text-text-primary data-[highlighted]:text-secondary-foreground focus:text-secondary-foreground',
        isUnderSlab && destructive && 'text-destructive',
        isUnderSlab && !destructive && 'text-secondary-foreground',
        className
      )}
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      {...itemProps}
    >
      {icon && (
        <span className="flex size-4.5 shrink-0 items-center justify-center text-inherit transition-colors duration-200 [&_svg]:size-4.5 [&_svg]:text-inherit">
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
