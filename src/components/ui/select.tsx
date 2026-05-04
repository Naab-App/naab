import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { CaretDownIcon, CaretUpIcon, CheckIcon } from '@phosphor-icons/react';
import { Select as SelectPrimitive } from 'radix-ui';
import { TruncateText } from '@/components/common/truncate-text';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  getFloatingSlabLayout,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import { useSuppressFloatingOverlayMotion } from '@/components/ui/popover';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

interface MobileSelectContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  value?: string;
  onValueChange?: (value: string, label?: string) => void;
  selectedLabel?: string;
  registerItem: (value: string, label: string) => void;
  setItemsForRegistration: (items: React.ReactNode) => void;
}

const MobileSelectContext = createContext<MobileSelectContextValue | null>(
  null
);

function useMobileSelect() {
  return useContext(MobileSelectContext);
}

const DesktopSelectOpenContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
  onOpenChange?: (open: boolean) => void;
} | null>(null);

function useDesktopSelectOpen() {
  return useContext(DesktopSelectOpenContext);
}

interface SelectHighlightContextValue {
  slabHighlight: FloatingSlabState | null;
  setSlabHighlight: React.Dispatch<
    React.SetStateAction<FloatingSlabState | null>
  >;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const SelectHighlightContext =
  createContext<SelectHighlightContextValue | null>(null);

function useSelectHighlight() {
  return useContext(SelectHighlightContext);
}

function getSelectSlabLayout(itemEl: HTMLElement, containerEl: HTMLElement) {
  const layout = getFloatingSlabLayout(itemEl, containerEl);
  const style = getComputedStyle(containerEl);
  const padStart = parseFloat(style.paddingInlineStart) || 0;
  const padEnd = parseFloat(style.paddingInlineEnd) || 0;

  return {
    ...layout,
    insetInlineStart: padStart,
    width: Math.max(0, containerEl.clientWidth - padStart - padEnd)
  };
}

function useSelectItemHighlight(itemValue: string) {
  const highlightContext = useSelectHighlight();
  const itemRef = useRef<HTMLDivElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!highlightContext || !itemRef.current) return;

    const container = highlightContext.containerRef.current;
    if (!container) return;

    highlightContext.setSlabHighlight({
      layout: getSelectSlabLayout(itemRef.current, container),
      itemKey: String(itemValue)
    });
  }, [highlightContext, itemValue]);

  return { itemRef, onMouseEnter };
}

const SELECT_TRIGGER_CLASS_NAME =
  'flex w-full h-10 min-w-0 cursor-pointer items-center justify-between gap-0 overflow-hidden rounded-lg border border-border-default bg-background-base ps-3 pe-2 outline-none transition-all duration-200 focus-visible:ring-0.4';

const SELECT_TRIGGER_ICON_CLASS_NAME = 'size-4 shrink-0 opacity-50';

const SELECT_LABEL_CLASS_NAME = 'text-muted-foreground px-2 py-1.5 text-xs';

const SELECT_SEPARATOR_CLASS_NAME =
  'bg-border pointer-events-none -mx-1 my-1 h-px';

const SELECT_ITEM_TEXT_CLASS_NAME =
  'block min-w-0 flex-1 truncate whitespace-nowrap text-start [&>*]:min-w-0 [&>*]:max-w-full [&>*]:truncate';

const SELECT_CONTENT_MATCH_TRIGGER_WIDTH_CLASS =
  'w-(--radix-select-trigger-width) max-w-[min(var(--radix-select-trigger-width),var(--radix-select-content-available-width))]';

const SELECT_CONTENT_INTRINSIC_WIDTH_CLASS =
  'w-max min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width)';

function renderSelectTriggerContent(children: React.ReactNode) {
  if (typeof children === 'string') {
    return (
      <TruncateText className="min-w-0 flex-initial shrink text-start">
        {children}
      </TruncateText>
    );
  }

  return (
    <span className="min-w-0 flex-initial shrink text-start truncate">
      {children}
    </span>
  );
}

function renderSelectItemText(children: React.ReactNode) {
  if (typeof children === 'string' || typeof children === 'number') {
    return (
      <TruncateText className="w-fit max-w-full text-start">
        {children}
      </TruncateText>
    );
  }

  return children;
}

function Select(props: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const {
    children,
    value,
    defaultValue,
    onValueChange,
    open: controlledOpen,
    onOpenChange,
    ...rootProps
  } = props;
  const { isMobile } = useBreakpoint();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<string | undefined>();
  const [itemsForRegistration, setItemsForRegistration] =
    useState<React.ReactNode>(null);
  const itemLabelsRef = useRef<Map<string, string>>(new Map());
  const pendingValueRef = useRef<string | undefined>(value);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const openDialogLayerCount = useDialogsStore(
    (state) => state.openDialogs.size + state.registeredDialogs.size
  );
  const previousOpenDialogLayerCountRef = useRef(openDialogLayerCount);

  React.useEffect(() => {
    pendingValueRef.current = value;
    if (value && itemLabelsRef.current.has(value)) {
      setSelectedLabel(itemLabelsRef.current.get(value));
    }
  }, [value]);

  const handleSetOpen = useCallback(
    (open: boolean) => {
      setMobileOpen(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  const handleValueChange = useCallback(
    (newValue: string, label?: string) => {
      const newLabel = label || itemLabelsRef.current.get(newValue);
      if (newLabel) {
        setSelectedLabel(newLabel);
      }
      handleSetOpen(false);
      requestAnimationFrame(() => {
        onValueChange?.(newValue);
      });
    },
    [onValueChange, handleSetOpen]
  );

  const registerItem = useCallback(
    (itemValue: string, label: string) => {
      itemLabelsRef.current.set(itemValue, label);
      const currentValue = pendingValueRef.current;
      if (itemValue === currentValue && !selectedLabel) {
        setSelectedLabel(label);
      }
    },
    [selectedLabel]
  );

  const desktopOpenValue = controlledOpen ?? desktopOpen;
  const handleDesktopOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        if (controlledOpen === undefined) {
          setDesktopOpen(false);
        }
        onOpenChange?.(next);
      }
    },
    [controlledOpen, onOpenChange]
  );

  const setOpenFromTrigger = useCallback(
    (next: boolean) => {
      if (next) {
        if (controlledOpen === undefined) {
          setDesktopOpen(true);
        }
        onOpenChange?.(true);
      } else {
        handleDesktopOpenChange(false);
      }
    },
    [controlledOpen, handleDesktopOpenChange, onOpenChange]
  );

  React.useEffect(() => {
    const previousOpenDialogLayerCount =
      previousOpenDialogLayerCountRef.current;
    previousOpenDialogLayerCountRef.current = openDialogLayerCount;

    if (
      openDialogLayerCount === 0 ||
      openDialogLayerCount <= previousOpenDialogLayerCount
    ) {
      return;
    }

    if (isMobile) {
      if (mobileOpen) {
        handleSetOpen(false);
      }

      return;
    }

    if (desktopOpenValue) {
      handleDesktopOpenChange(false);
    }
  }, [
    desktopOpenValue,
    handleDesktopOpenChange,
    handleSetOpen,
    isMobile,
    mobileOpen,
    openDialogLayerCount
  ]);

  if (isMobile) {
    return (
      <MobileSelectContext.Provider
        value={{
          open: mobileOpen,
          setOpen: handleSetOpen,
          value,
          onValueChange: handleValueChange,
          selectedLabel,
          registerItem,
          setItemsForRegistration
        }}
      >
        <Drawer open={mobileOpen} onOpenChange={handleSetOpen}>
          {children}
        </Drawer>
        {itemsForRegistration && (
          <div style={{ display: 'none' }} data-no-focus>
            {itemsForRegistration}
          </div>
        )}
      </MobileSelectContext.Provider>
    );
  }

  return (
    <DesktopSelectOpenContext.Provider
      value={{
        open: desktopOpenValue,
        setOpen: setOpenFromTrigger,
        onOpenChange
      }}
    >
      <SelectPrimitive.Root
        data-slot="select"
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        open={desktopOpenValue}
        onOpenChange={handleDesktopOpenChange}
        {...rootProps}
      >
        {children}
      </SelectPrimitive.Root>
    </DesktopSelectOpenContext.Provider>
  );
}

function SelectGroup(
  props: React.ComponentProps<typeof SelectPrimitive.Group>
) {
  const { ...groupProps } = props;
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    const { ref: _ref, ...divProps } = groupProps;

    return <div data-slot="select-group" {...divProps} />;
  }

  return <SelectPrimitive.Group data-slot="select-group" {...groupProps} />;
}

function SelectValue(
  props: React.ComponentProps<typeof SelectPrimitive.Value>
) {
  const { placeholder, children, className, ...valueProps } = props;
  const mobileContext = useMobileSelect();

  if (mobileContext) {
    const displayValue = mobileContext.selectedLabel || children || placeholder;

    return (
      <TruncateText
        data-slot="select-value"
        className={cn('min-w-0 flex-initial shrink text-start', className)}
        {...valueProps}
      >
        {typeof displayValue === 'string'
          ? displayValue
          : String(displayValue ?? '')}
      </TruncateText>
    );
  }

  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={placeholder}
      className={cn(
        'min-w-0 flex-initial shrink text-start truncate',
        className
      )}
      {...valueProps}
    >
      {typeof children === 'string' ? (
        <TruncateText>{children}</TruncateText>
      ) : (
        children
      )}
    </SelectPrimitive.Value>
  );
}

function SelectTrigger(
  props: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
    size?: 'sm' | 'default';
    showChevron?: boolean;
  }
) {
  const {
    className,
    size = 'default',
    children,
    showChevron = true,
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    onKeyDown: onKeyDownProp,
    ...triggerProps
  } = props;
  const mobileContext = useMobileSelect();
  const desktopSelectOpen = useDesktopSelectOpen();
  const direction = useDirection();

  if (mobileContext) {
    const { ref: _ref, ...triggerPropsWithoutRef } = triggerProps;

    return (
      <button
        type="button"
        data-slot="select-trigger"
        data-size={size}
        dir={direction}
        className={cn(SELECT_TRIGGER_CLASS_NAME, className)}
        onPointerDown={(event) => {
          onPointerDownProp?.(event);
          if (!event.defaultPrevented) {
            hapticFromPointerEvent(event);
          }
        }}
        onClick={(event) => {
          onClickProp?.(event);
          if (!event.defaultPrevented) {
            mobileContext.setOpen(true);
          }
        }}
        {...triggerPropsWithoutRef}
      >
        {renderSelectTriggerContent(children)}
        {showChevron ? (
          <CaretDownIcon
            className={SELECT_TRIGGER_ICON_CLASS_NAME}
            weight="regular"
          />
        ) : null}
      </button>
    );
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      dir={direction}
      className={cn(SELECT_TRIGGER_CLASS_NAME, className)}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (!e.defaultPrevented) {
          hapticFromPointerEvent(e);
        }
      }}
      onKeyDown={(e) => {
        onKeyDownProp?.(e);
        if (e.defaultPrevented || !desktopSelectOpen) {
          return;
        }
        if (desktopSelectOpen.open) {
          return;
        }
        if (
          e.key !== 'Enter' &&
          e.key !== ' ' &&
          e.key !== 'ArrowDown' &&
          e.key !== 'ArrowUp'
        ) {
          return;
        }
        e.preventDefault();
        desktopSelectOpen.setOpen(true);
      }}
      onClick={
        desktopSelectOpen
          ? (e) => {
              desktopSelectOpen.setOpen(!desktopSelectOpen.open);
              onClickProp?.(e);
            }
          : onClickProp
      }
      {...triggerProps}
    >
      {renderSelectTriggerContent(children)}
      {showChevron ? (
        <SelectPrimitive.Icon asChild>
          <CaretDownIcon
            className={SELECT_TRIGGER_ICON_CLASS_NAME}
            weight="regular"
          />
        </SelectPrimitive.Icon>
      ) : null}
    </SelectPrimitive.Trigger>
  );
}

type SelectContentProps = React.ComponentProps<
  typeof SelectPrimitive.Content
> & {
  matchTriggerWidth?: boolean;
};

function SelectContent(props: SelectContentProps) {
  const {
    className,
    children,
    position = 'popper',
    align = 'center',
    collisionPadding = 16,
    matchTriggerWidth = true,
    onKeyDown,
    onCloseAutoFocus,
    onAnimationEnd,
    ...contentProps
  } = props;
  const mobileContext = useMobileSelect();
  const desktopSelectOpen = useDesktopSelectOpen();
  const direction = useDirection();
  const touchScreen = useTouchScreen();
  const suppressFloatingOverlayMotion = useSuppressFloatingOverlayMotion();
  const [slabHighlight, setSlabHighlight] = useState<FloatingSlabState | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const preferCheckedOnOpenRef = useRef(false);
  const pointerInsideViewportRef = useRef(false);
  const keepPointerLeaveSlabRef = useRef(false);
  const slabHighlightRef = useRef<FloatingSlabState | null>(null);

  const updateSlabHighlight = useCallback(
    (state: React.SetStateAction<FloatingSlabState | null>) => {
      setSlabHighlight((currentSlabHighlight) => {
        const nextSlabHighlight =
          typeof state === 'function' ? state(currentSlabHighlight) : state;

        slabHighlightRef.current = nextSlabHighlight;

        return nextSlabHighlight;
      });
    },
    []
  );

  const contextValue = React.useMemo(
    () => ({
      slabHighlight,
      setSlabHighlight: updateSlabHighlight,
      containerRef
    }),
    [slabHighlight, updateSlabHighlight]
  );

  const syncSlabFromViewport = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const highlightedEl = container.querySelector<HTMLElement>(
      '[data-slot="select-item"][data-highlighted]'
    );
    const checkedEl = container.querySelector<HTMLElement>(
      '[data-slot="select-item"][data-state="checked"]'
    );
    const activeEl =
      preferCheckedOnOpenRef.current && checkedEl
        ? checkedEl
        : (highlightedEl ?? checkedEl);
    const shouldKeepPointerLeaveSlab =
      keepPointerLeaveSlabRef.current &&
      !pointerInsideViewportRef.current &&
      !preferCheckedOnOpenRef.current &&
      slabHighlightRef.current != null &&
      (!activeEl || (checkedEl && activeEl === checkedEl));
    if (shouldKeepPointerLeaveSlab) {
      return;
    }

    if (!activeEl) {
      updateSlabHighlight(null);

      return;
    }

    const itemValue = activeEl.getAttribute('data-select-item-value');
    if (itemValue == null) {
      updateSlabHighlight(null);

      return;
    }

    const itemKey = String(itemValue);
    const layout = getSelectSlabLayout(activeEl, container);
    preferCheckedOnOpenRef.current = false;
    keepPointerLeaveSlabRef.current = false;

    updateSlabHighlight((currentSlabHighlight) => ({
      layout,
      itemKey,
      instantTransition: currentSlabHighlight == null
    }));
  }, [updateSlabHighlight]);

  useLayoutEffect(() => {
    if (mobileContext) {
      return;
    }

    if (!desktopSelectOpen?.open) {
      preferCheckedOnOpenRef.current = false;
      pointerInsideViewportRef.current = false;
      keepPointerLeaveSlabRef.current = false;
      updateSlabHighlight(null);

      return;
    }

    pointerInsideViewportRef.current = false;
    keepPointerLeaveSlabRef.current = false;
    preferCheckedOnOpenRef.current = true;

    let cancelled = false;
    let unsub: (() => void) | undefined;

    const attachObservers = (): (() => void) | undefined => {
      const container = containerRef.current;
      if (!container) {
        return undefined;
      }

      const queueSync = () => {
        requestAnimationFrame(() => {
          if (!cancelled) {
            syncSlabFromViewport();
          }
        });
      };

      requestAnimationFrame(queueSync);

      const mutationObserver = new MutationObserver(queueSync);
      mutationObserver.observe(container, {
        subtree: true,
        attributes: true,
        attributeFilter: ['data-highlighted', 'data-state']
      });

      const onScroll = () => {
        queueSync();
      };
      container.addEventListener('scroll', onScroll, { passive: true });

      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(queueSync)
          : null;
      resizeObserver?.observe(container);

      return () => {
        mutationObserver.disconnect();
        container.removeEventListener('scroll', onScroll);
        resizeObserver?.disconnect();
      };
    };

    unsub = attachObservers();

    let rafId = 0;
    if (!unsub) {
      rafId = requestAnimationFrame(() => {
        unsub = attachObservers();
      });
    }

    return () => {
      cancelled = true;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
      }
      unsub?.();
    };
  }, [mobileContext, desktopSelectOpen?.open, syncSlabFromViewport]);

  React.useEffect(() => {
    if (mobileContext) {
      mobileContext.setItemsForRegistration(children);
    }
  }, [mobileContext, children]);

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      event.preventDefault();
      onCloseAutoFocus?.(event);
    },
    [onCloseAutoFocus]
  );

  const handleContentKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      keepPointerLeaveSlabRef.current = false;
      onKeyDown?.(event);
    },
    [onKeyDown]
  );

  const handleAnimationEnd = useCallback(
    (event: React.AnimationEvent<HTMLDivElement>) => {
      onAnimationEnd?.(event);
      if (!event.defaultPrevented) {
        syncSlabFromViewport();
      }
    },
    [onAnimationEnd, syncSlabFromViewport]
  );

  if (mobileContext) {
    return (
      <DrawerContent
        data-slot="select-content-mobile"
        side="bottom"
        showCloseButton={false}
        className="max-h-[70dvh] overflow-hidden flex flex-col p-0"
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        <div className="flex-1 min-w-0 p-2 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
      </DrawerContent>
    );
  }

  return (
    <SelectHighlightContext.Provider value={contextValue}>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="select-content"
          dir={direction}
          onKeyDown={handleContentKeyDown}
          onCloseAutoFocus={handleCloseAutoFocus}
          onAnimationEnd={handleAnimationEnd}
          className={cn(
            'bg-background-base text-popover-foreground relative z-[70] max-h-(--radix-select-content-available-height) min-w-0 origin-(--radix-select-content-transform-origin) overflow-hidden rounded-lg border border-border-default shadow-md',
            !suppressFloatingOverlayMotion &&
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
            position === 'popper' &&
              cn(
                matchTriggerWidth
                  ? SELECT_CONTENT_MATCH_TRIGGER_WIDTH_CLASS
                  : SELECT_CONTENT_INTRINSIC_WIDTH_CLASS,
                'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1'
              ),
            position === 'item-aligned' && 'min-w-32',
            className
          )}
          position={position}
          align={align}
          collisionPadding={collisionPadding}
          {...contentProps}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.Viewport
            ref={containerRef}
            className={cn(
              'relative min-h-0 p-1',
              position === 'popper' &&
                cn(
                  'h-(--radix-select-trigger-height) w-full overflow-x-hidden scroll-my-1',
                  matchTriggerWidth
                    ? 'min-w-0 max-w-[min(var(--radix-select-trigger-width),var(--radix-select-content-available-width))]'
                    : 'min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width)'
                )
            )}
            onMouseEnter={() => {
              pointerInsideViewportRef.current = true;
              keepPointerLeaveSlabRef.current = false;
            }}
            onMouseLeave={() => {
              pointerInsideViewportRef.current = false;
              keepPointerLeaveSlabRef.current = true;
            }}
          >
            <FloatingListSlabLayer
              motionKey="select-highlight"
              roundedClassName="rounded-sm"
              show={!touchScreen.hasTouchCapability}
              slab={slabHighlight}
            />
            {children}
          </SelectPrimitive.Viewport>
          <SelectScrollDownButton />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectHighlightContext.Provider>
  );
}

function SelectLabel(
  props: React.ComponentProps<typeof SelectPrimitive.Label>
) {
  const { className, ...labelProps } = props;
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    const { ref: _ref, ...labelPropsWithoutRef } = labelProps;

    return (
      <div
        data-slot="select-label"
        className={cn(SELECT_LABEL_CLASS_NAME, className)}
        {...labelPropsWithoutRef}
      />
    );
  }

  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn(SELECT_LABEL_CLASS_NAME, className)}
      {...labelProps}
    />
  );
}

type SelectItemProps = React.ComponentProps<typeof SelectPrimitive.Item> & {
  itemLabel?: string;
};

function SelectItem(props: SelectItemProps) {
  const {
    className,
    children,
    value,
    disabled = false,
    onClick: onClickProp,
    onMouseEnter: onMouseEnterProp,
    onPointerDown: onPointerDownProp,
    itemLabel,
    ...itemProps
  } = props;
  const touchScreen = useTouchScreen();
  const mobileContext = useMobileSelect();
  const direction = useDirection();
  const highlightContext = useSelectHighlight();
  const { itemRef, onMouseEnter } = useSelectItemHighlight(value);
  const isUnderSlab = isSlabOverItem(
    highlightContext?.slabHighlight,
    String(value)
  );

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  const labelText =
    itemLabel ?? (typeof children === 'string' ? children : undefined);

  React.useLayoutEffect(() => {
    if (mobileContext && labelText) {
      mobileContext.registerItem(value, labelText);
    }
  }, [mobileContext, value, labelText]);

  if (mobileContext) {
    const isSelected = mobileContext.value === value;

    return (
      <button
        type="button"
        data-slot="select-item"
        disabled={disabled}
        dir={direction}
        className={cn(
          'relative flex min-h-12 w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden whitespace-nowrap rounded-lg ps-3 pe-2 py-3 text-base outline-hidden select-none transition-colors [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg]:text-inherit',
          isSelected
            ? 'bg-secondary text-secondary-foreground'
            : 'text-text-secondary hover:bg-background-muted hover:text-text-primary',
          disabled && 'pointer-events-none opacity-50',
          className
        )}
        onPointerDown={(event) => {
          onPointerDownProp?.(event as never);
          if (event.defaultPrevented || disabled) {
            return;
          }
          hapticFromPointerEvent(event);
        }}
        onClick={(event) => {
          onClickProp?.(event as never);
          if (event.defaultPrevented || disabled) {
            return;
          }
          mobileContext.onValueChange?.(value, labelText);
        }}
      >
        <span className={SELECT_ITEM_TEXT_CLASS_NAME}>
          {renderSelectItemText(children)}
        </span>
        <span className="flex size-5 shrink-0 items-center justify-center">
          {isSelected && <CheckIcon className="size-5" weight="bold" />}
        </span>
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      ref={itemRef}
      data-slot="select-item"
      data-select-item-value={value}
      disabled={disabled}
      value={value}
      className={cn(
        "relative z-10 flex min-h-8 w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden whitespace-nowrap rounded-sm ps-2 pe-2 py-1.5 text-sm text-text-secondary outline-hidden select-none transition-colors duration-200 data-[state=checked]:font-medium data-[state=checked]:text-text-primary data-[highlighted]:text-secondary-foreground data-[state=checked]:data-[highlighted]:text-secondary-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-inherit [&_svg:not([class*='size-'])]:size-4",
        touchScreen.hasTouchCapability && 'data-[highlighted]:bg-secondary',
        isUnderSlab &&
          'text-secondary-foreground data-[state=checked]:text-secondary-foreground',
        className
      )}
      onClick={onClickProp}
      onMouseEnter={handleMouseEnter}
      onPointerDown={(e) => {
        onPointerDownProp?.(e);
        if (e.defaultPrevented || disabled) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      {...itemProps}
      dir={direction}
    >
      <SelectPrimitive.ItemText
        data-slot="select-item-text"
        className={SELECT_ITEM_TEXT_CLASS_NAME}
      >
        {renderSelectItemText(children)}
      </SelectPrimitive.ItemText>
      <span className="flex size-3.5 shrink-0 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" weight="regular" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator(
  props: React.ComponentProps<typeof SelectPrimitive.Separator>
) {
  const { className, ...separatorProps } = props;
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    const { ref: _ref, ...separatorPropsWithoutRef } = separatorProps;

    return (
      <div
        data-slot="select-separator"
        className={cn(SELECT_SEPARATOR_CLASS_NAME, className)}
        {...separatorPropsWithoutRef}
      />
    );
  }

  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn(SELECT_SEPARATOR_CLASS_NAME, className)}
      {...separatorProps}
    />
  );
}

function SelectScrollUpButton(
  props: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>
) {
  const { className, ...scrollUpProps } = props;

  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...scrollUpProps}
    >
      <CaretUpIcon className="size-4" weight="regular" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton(
  props: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>
) {
  const { className, ...scrollDownProps } = props;

  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...scrollDownProps}
    >
      <CaretDownIcon className="size-4" weight="regular" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue
};
