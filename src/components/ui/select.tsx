import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState
} from 'react';
import { CaretDownIcon, CaretUpIcon, CheckIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { Select as SelectPrimitive } from 'radix-ui';
import { TruncateText } from '@/components/common/truncate-text';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';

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

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SelectHighlightContextValue {
  highlightRect: HighlightRect | null;
  setHighlightRect: (rect: HighlightRect | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const SelectHighlightContext =
  createContext<SelectHighlightContextValue | null>(null);

function useSelectHighlight() {
  return useContext(SelectHighlightContext);
}

function useSelectItemHighlight() {
  const highlightContext = useSelectHighlight();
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
      height: itemRect.height
    });
  }, [highlightContext]);

  return { itemRef, onMouseEnter };
}

const SELECT_TRIGGER_CLASS_NAME =
  'flex h-10 cursor-pointer items-center justify-between gap-x-3 overflow-hidden rounded-lg border border-border-default bg-background-base px-3 outline-none transition-all duration-200 focus-visible:ring-0.4';

const SELECT_TRIGGER_ICON_CLASS_NAME = 'size-4 shrink-0 opacity-50';

const SELECT_LABEL_CLASS_NAME = 'text-muted-foreground px-2 py-1.5 text-xs';

const SELECT_SEPARATOR_CLASS_NAME =
  'bg-border pointer-events-none -mx-1 my-1 h-px';

function renderSelectTriggerContent(children: React.ReactNode) {
  if (typeof children === 'string') {
    return (
      <TruncateText className="flex-1 min-w-0 text-start">
        {children}
      </TruncateText>
    );
  }

  return <span className="min-w-0 text-start truncate">{children}</span>;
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

  const desktopOpenValue =
    controlledOpen !== undefined ? controlledOpen : desktopOpen;
  const handleDesktopOpenChange = useCallback(
    (next: boolean) => {
      if (next === false) {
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
          <div style={{ display: 'none' }} aria-hidden="true">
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
        className={cn('flex-1 min-w-0 text-start', className)}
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
      className={cn('min-w-0 text-start truncate', className)}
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
  }
) {
  const {
    className,
    size = 'default',
    children,
    onClick: onClickProp,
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
        onClick={(event) => {
          onClickProp?.(event);
          if (!event.defaultPrevented) {
            mobileContext.setOpen(true);
          }
        }}
        {...triggerPropsWithoutRef}
      >
        {renderSelectTriggerContent(children)}
        <CaretDownIcon
          className={SELECT_TRIGGER_ICON_CLASS_NAME}
          weight="regular"
        />
      </button>
    );
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      dir={direction}
      className={cn(SELECT_TRIGGER_CLASS_NAME, className)}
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
      <SelectPrimitive.Icon asChild>
        <CaretDownIcon
          className={SELECT_TRIGGER_ICON_CLASS_NAME}
          weight="regular"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent(
  props: React.ComponentProps<typeof SelectPrimitive.Content>
) {
  const {
    className,
    children,
    position = 'popper',
    align = 'center',
    collisionPadding = 16,
    onCloseAutoFocus,
    ...contentProps
  } = props;
  const mobileContext = useMobileSelect();
  const direction = useDirection();
  const { isAbove } = useBreakpoint();
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = React.useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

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
          onCloseAutoFocus={handleCloseAutoFocus}
          className={cn(
            'bg-background-base text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--radix-select-content-available-height) min-w-32 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border border-border-default shadow-md',
            position === 'popper' &&
              'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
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
              'relative p-1',
              position === 'popper' &&
                'h-(--radix-select-trigger-height) w-full min-w-(--radix-select-trigger-width) scroll-my-1'
            )}
            onMouseLeave={() => setHighlightRect(null)}
          >
            <AnimatePresence>
              {highlightRect && isAbove('2xl') && (
                <motion.div
                  key="select-highlight"
                  className="pointer-events-none absolute z-0 rounded-sm bg-secondary"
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

function SelectItem(props: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const {
    className,
    children,
    value,
    disabled = false,
    onClick: onClickProp,
    onMouseEnter: onMouseEnterProp,
    ...itemProps
  } = props;
  const mobileContext = useMobileSelect();
  const { itemRef, onMouseEnter } = useSelectItemHighlight();

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  const labelText = typeof children === 'string' ? children : undefined;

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
        className={cn(
          'relative w-full cursor-pointer flex items-center gap-3 rounded-lg px-3 py-3 text-base outline-hidden select-none transition-colors',
          isSelected
            ? 'bg-secondary text-secondary-foreground'
            : 'hover:bg-background-subtle',
          disabled && 'pointer-events-none opacity-50',
          className
        )}
        onClick={(event) => {
          onClickProp?.(event as never);
          if (event.defaultPrevented || disabled) {
            return;
          }
          mobileContext.onValueChange?.(value, labelText);
        }}
      >
        <span className="min-w-0 text-start truncate">{children}</span>
        {isSelected && <CheckIcon className="size-5 shrink-0" weight="bold" />}
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      ref={itemRef}
      data-slot="select-item"
      disabled={disabled}
      value={value}
      className={cn(
        "relative z-10 cursor-pointer focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex w-full items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      onClick={onClickProp}
      onMouseEnter={handleMouseEnter}
      {...itemProps}
    >
      <span className="absolute end-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" weight="regular" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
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
