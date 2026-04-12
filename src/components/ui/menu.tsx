'use client';

import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState
} from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { CaretRightIcon, CheckIcon } from '@phosphor-icons/react';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  type FloatingSlabVariant,
  getFloatingSlabLayout,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import { useSuppressFloatingOverlayMotion } from '@/components/ui/popover';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

interface MenuHighlightContextValue {
  slab: FloatingSlabState | null;
  setSlab: (state: FloatingSlabState | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const MenuHighlightContext = createContext<MenuHighlightContextValue | null>(
  null
);

function useMenuHighlight() {
  return useContext(MenuHighlightContext);
}

function useMenuItemHighlight(
  itemKey: string,
  variant: FloatingSlabVariant = 'default'
) {
  const highlightContext = useMenuHighlight();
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

interface MenuOpenContextValue {
  openMenu: () => void;
  isOpen: boolean;
  openedByMouseDown: React.RefObject<boolean>;
}

const MenuOpenContext = createContext<MenuOpenContextValue | null>(null);

function Menu(props: MenuPrimitive.Root.Props) {
  const {
    onOpenChange,
    open: controlledOpen,
    defaultOpen,
    children,
    ...rootProps
  } = props;
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
  const openedByMouseDown = useRef(false);
  const open = isControlled ? controlledOpen : internalOpen;

  const directSetOpen = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      onOpenChange?.(nextOpen, { reason: 'imperative-action' } as never);
    },
    [isControlled, onOpenChange]
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (openedByMouseDown.current) {
        openedByMouseDown.current = false;
        if (!nextOpen) {
          return;
        }
      }
      if (!nextOpen) {
        (document.activeElement as HTMLElement)?.blur();
      }
      directSetOpen(nextOpen);
    },
    [directSetOpen]
  );

  const openMenu = useCallback(() => {
    directSetOpen(true);
  }, [directSetOpen]);

  const contextValue = React.useMemo(
    () => ({ openMenu, isOpen: open, openedByMouseDown }),
    [openMenu, open]
  );

  return (
    <MenuOpenContext.Provider value={contextValue}>
      <MenuPrimitive.Root
        open={open}
        onOpenChange={handleOpenChange}
        {...rootProps}
      >
        {children}
      </MenuPrimitive.Root>
    </MenuOpenContext.Provider>
  );
}

const MenuPortal = MenuPrimitive.Portal;

function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  const {
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    ...rest
  } = props;
  const menuOpenContext = useContext(MenuOpenContext);
  const cleanupRef = useRef<(() => void) | null>(null);

  React.useEffect(() => {
    return () => cleanupRef.current?.();
  }, []);

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event as never);
      if (event.button !== 0 || event.defaultPrevented) return;
      if (menuOpenContext && !menuOpenContext.isOpen) {
        menuOpenContext.openedByMouseDown.current = true;
        menuOpenContext.openMenu();

        cleanupRef.current?.();
        const resetOnPointerUp = () => {
          setTimeout(() => {
            menuOpenContext.openedByMouseDown.current = false;
          }, 0);
          cleanupRef.current = null;
        };
        document.addEventListener('pointerup', resetOnPointerUp, {
          once: true
        });
        cleanupRef.current = () => {
          document.removeEventListener('pointerup', resetOnPointerUp);
        };
      }
    },
    [onClickProp, menuOpenContext]
  );

  return (
    <MenuPrimitive.Trigger
      data-slot="menu-trigger"
      {...rest}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || rest.disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      onClick={handleClick}
    />
  );
}

function MenuPopup(
  props: MenuPrimitive.Popup.Props & {
    align?: MenuPrimitive.Positioner.Props['align'];
    sideOffset?: MenuPrimitive.Positioner.Props['sideOffset'];
    alignOffset?: MenuPrimitive.Positioner.Props['alignOffset'];
    side?: MenuPrimitive.Positioner.Props['side'];
    collisionPadding?: MenuPrimitive.Positioner.Props['collisionPadding'];
  }
) {
  const {
    children,
    className,
    sideOffset = 4,
    align = 'center',
    alignOffset,
    side = 'bottom',
    collisionPadding = 16,
    ...popupProps
  } = props;

  const { isAbove } = useBreakpoint();
  const suppressFloatingOverlayMotion = useSuppressFloatingOverlayMotion();
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = React.useMemo(
    () => ({ slab, setSlab, containerRef }),
    [slab]
  );

  return (
    <MenuHighlightContext.Provider value={contextValue}>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner
          align={align}
          alignOffset={alignOffset}
          className="z-50"
          collisionPadding={collisionPadding}
          data-slot="menu-positioner"
          side={side}
          sideOffset={sideOffset}
        >
          <MenuPrimitive.Popup
            className={cn(
              'relative flex not-[class*="w-"]:min-w-40 origin-(--transform-origin) rounded-xl border border-border-default bg-background-overlay text-text-primary shadow-lg outline-none focus:outline-none',
              !suppressFloatingOverlayMotion &&
                'data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0 data-[closed]:slide-out-to-top-2 data-[open]:slide-in-from-top-2',
              className
            )}
            data-slot="menu-popup"
            {...popupProps}
          >
            <div
              ref={containerRef}
              className="relative max-h-(--available-height) w-full overflow-y-auto p-1.5"
              onMouseLeave={() => setSlab(null)}
            >
              <FloatingListSlabLayer
                motionKey="menu-highlight"
                roundedClassName="rounded-lg"
                show={isAbove('2xl')}
                slab={slab}
              />
              {children}
            </div>
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuHighlightContext.Provider>
  );
}

function MenuGroup(props: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="menu-group" {...props} />;
}

function MenuItem(
  props: MenuPrimitive.Item.Props & {
    inset?: boolean;
    variant?: 'default' | 'destructive';
  }
) {
  const {
    className,
    inset,
    variant = 'default',
    disabled,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    ...itemProps
  } = props;

  const itemKey = useId();
  const menuHighlight = useMenuHighlight();
  const { itemRef, onMouseEnter } = useMenuItemHighlight(
    itemKey,
    variant === 'destructive' ? 'destructive' : 'default'
  );
  const isUnderSlab = isSlabOverItem(menuHighlight?.slab, itemKey);

  const handleMouseEnter: MenuPrimitive.Item.Props['onMouseEnter'] = (e) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <MenuPrimitive.Item
      ref={itemRef}
      className={cn(
        'relative z-10 flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 data-disabled:pointer-events-none data-highlighted:text-secondary-foreground data-inset:ps-10 data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:text-destructive data-disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg:not([class*="size-"])]:size-5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-inherit',
        isUnderSlab &&
          variant === 'destructive' &&
          'text-destructive data-[variant=destructive]:text-destructive',
        isUnderSlab && variant !== 'destructive' && 'text-secondary-foreground',
        className
      )}
      data-inset={inset}
      data-slot="menu-item"
      data-variant={variant}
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
    />
  );
}

function MenuCheckboxItem(props: MenuPrimitive.CheckboxItem.Props) {
  const {
    className,
    children,
    checked,
    disabled,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    ...checkboxItemProps
  } = props;

  const itemKey = useId();
  const menuHighlight = useMenuHighlight();
  const { itemRef, onMouseEnter } = useMenuItemHighlight(itemKey, 'default');
  const isUnderSlab = isSlabOverItem(menuHighlight?.slab, itemKey);

  const handleMouseEnter: MenuPrimitive.CheckboxItem.Props['onMouseEnter'] = (
    e
  ) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <MenuPrimitive.CheckboxItem
      ref={itemRef}
      checked={checked}
      className={cn(
        'relative z-10 grid min-h-10 in-data-[side=none]:min-w-[calc(var(--anchor-width)+1.25rem)] cursor-pointer grid-cols-[1.25rem_1fr] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 data-disabled:pointer-events-none data-highlighted:text-secondary-foreground data-disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg:not([class*="size-"])]:size-5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-inherit',
        isUnderSlab && 'text-secondary-foreground',
        className
      )}
      data-slot="menu-checkbox-item"
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      {...checkboxItemProps}
    >
      <MenuPrimitive.CheckboxItemIndicator className="col-start-1 flex full-center">
        <CheckIcon weight="bold" />
      </MenuPrimitive.CheckboxItemIndicator>
      <span className="col-start-2">{children}</span>
    </MenuPrimitive.CheckboxItem>
  );
}

function MenuRadioGroup(props: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot="menu-radio-group" {...props} />;
}

function MenuRadioItem(props: MenuPrimitive.RadioItem.Props) {
  const {
    className,
    children,
    disabled,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    ...radioItemProps
  } = props;

  const itemKey = useId();
  const menuHighlight = useMenuHighlight();
  const { itemRef, onMouseEnter } = useMenuItemHighlight(itemKey, 'default');
  const isUnderSlab = isSlabOverItem(menuHighlight?.slab, itemKey);

  const handleMouseEnter: MenuPrimitive.RadioItem.Props['onMouseEnter'] = (
    e
  ) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <MenuPrimitive.RadioItem
      ref={itemRef}
      className={cn(
        'relative z-10 grid min-h-10 in-data-[side=none]:min-w-[calc(var(--anchor-width)+1.25rem)] cursor-pointer grid-cols-[1.25rem_1fr] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 data-disabled:pointer-events-none data-highlighted:text-secondary-foreground data-disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg:not([class*="size-"])]:size-5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-inherit',
        isUnderSlab && 'text-secondary-foreground',
        className
      )}
      data-slot="menu-radio-item"
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      {...radioItemProps}
    >
      <MenuPrimitive.RadioItemIndicator className="col-start-1 flex full-center">
        <CheckIcon weight="bold" />
      </MenuPrimitive.RadioItemIndicator>
      <span className="col-start-2">{children}</span>
    </MenuPrimitive.RadioItem>
  );
}

function MenuGroupLabel(
  props: MenuPrimitive.GroupLabel.Props & {
    inset?: boolean;
  }
) {
  const { className, inset, ...groupLabelProps } = props;

  return (
    <MenuPrimitive.GroupLabel
      className={cn(
        'px-3 py-2 font-bold text-text-tertiary text-[10px] uppercase tracking-widest data-inset:ps-10',
        className
      )}
      data-inset={inset}
      data-slot="menu-label"
      {...groupLabelProps}
    />
  );
}

function MenuSeparator(props: MenuPrimitive.Separator.Props) {
  const { className, ...separatorProps } = props;

  return (
    <MenuPrimitive.Separator
      className={cn('-mx-1.5 my-1.5 h-px bg-border', className)}
      data-slot="menu-separator"
      {...separatorProps}
    />
  );
}

function MenuShortcut(props: React.ComponentProps<'span'>) {
  const { className, ...shortcutProps } = props;

  return (
    <span
      className={cn(
        'ms-auto font-medium text-text-tertiary text-xs tracking-widest',
        className
      )}
      data-slot="menu-shortcut"
      {...shortcutProps}
    />
  );
}

function MenuSub(props: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="menu-sub" {...props} />;
}

function MenuSubTrigger(
  props: MenuPrimitive.SubmenuTrigger.Props & {
    inset?: boolean;
  }
) {
  const {
    className,
    inset,
    children,
    disabled,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    ...submenuTriggerProps
  } = props;

  const itemKey = useId();
  const menuHighlight = useMenuHighlight();
  const { itemRef, onMouseEnter } = useMenuItemHighlight(itemKey, 'default');
  const isUnderSlab = isSlabOverItem(menuHighlight?.slab, itemKey);

  const handleMouseEnter: MenuPrimitive.SubmenuTrigger.Props['onMouseEnter'] = (
    e
  ) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  return (
    <MenuPrimitive.SubmenuTrigger
      ref={itemRef}
      className={cn(
        'relative z-10 flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 data-disabled:pointer-events-none data-popup-open:bg-secondary data-inset:ps-10 data-highlighted:text-secondary-foreground data-popup-open:text-secondary-foreground data-disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg:not([class*="size-"])]:size-5 [&_svg]:pointer-events-none [&_svg]:text-inherit',
        isUnderSlab &&
          'text-secondary-foreground data-popup-open:text-secondary-foreground',
        className
      )}
      data-inset={inset}
      data-slot="menu-sub-trigger"
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      {...submenuTriggerProps}
    >
      {children}
      <CaretRightIcon
        className="-me-1 ms-auto opacity-60 rtl:rotate-180"
        weight="bold"
      />
    </MenuPrimitive.SubmenuTrigger>
  );
}

function MenuSubPopup(
  props: MenuPrimitive.Popup.Props & {
    align?: MenuPrimitive.Positioner.Props['align'];
    sideOffset?: MenuPrimitive.Positioner.Props['sideOffset'];
    alignOffset?: MenuPrimitive.Positioner.Props['alignOffset'];
  }
) {
  const {
    className,
    sideOffset = 0,
    alignOffset,
    align = 'start',
    ...subPopupProps
  } = props;

  const defaultAlignOffset = align !== 'center' ? -6 : undefined;

  return (
    <MenuPopup
      align={align}
      alignOffset={alignOffset ?? defaultAlignOffset}
      className={className}
      data-slot="menu-sub-content"
      side="inline-end"
      sideOffset={sideOffset}
      {...subPopupProps}
    />
  );
}

export {
  Menu,
  Menu as DropdownMenu,
  MenuPortal,
  MenuPortal as DropdownMenuPortal,
  MenuTrigger,
  MenuTrigger as DropdownMenuTrigger,
  MenuPopup,
  MenuPopup as DropdownMenuContent,
  MenuGroup,
  MenuGroup as DropdownMenuGroup,
  MenuItem,
  MenuItem as DropdownMenuItem,
  MenuCheckboxItem,
  MenuCheckboxItem as DropdownMenuCheckboxItem,
  MenuRadioGroup,
  MenuRadioGroup as DropdownMenuRadioGroup,
  MenuRadioItem,
  MenuRadioItem as DropdownMenuRadioItem,
  MenuGroupLabel,
  MenuGroupLabel as DropdownMenuLabel,
  MenuSeparator,
  MenuSeparator as DropdownMenuSeparator,
  MenuShortcut,
  MenuShortcut as DropdownMenuShortcut,
  MenuSub,
  MenuSub as DropdownMenuSub,
  MenuSubTrigger,
  MenuSubTrigger as DropdownMenuSubTrigger,
  MenuSubPopup,
  MenuSubPopup as DropdownMenuSubContent
};
