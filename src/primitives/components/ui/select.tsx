import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState
} from 'react';
import {
  CaretDownIcon,
  CaretUpIcon,
  CheckIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { Select as SelectPrimitive } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Sheet, SheetClose, SheetContent } from '@/components/ui/sheet';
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
}

const MobileSelectContext = createContext<MobileSelectContextValue | null>(
  null
);

function useMobileSelect() {
  return useContext(MobileSelectContext);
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
  const itemLabelsRef = useRef<Map<string, string>>(new Map());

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
      const prevLabel = itemLabelsRef.current.get(itemValue);
      itemLabelsRef.current.set(itemValue, label);
      if (itemValue === value && prevLabel !== label) {
        setSelectedLabel(label);
      }
    },
    [value]
  );

  React.useEffect(() => {
    if (value && itemLabelsRef.current.has(value)) {
      setSelectedLabel(itemLabelsRef.current.get(value));
    }
  }, [value]);

  if (isMobile) {
    return (
      <MobileSelectContext.Provider
        value={{
          open: mobileOpen,
          setOpen: handleSetOpen,
          value,
          onValueChange: handleValueChange,
          selectedLabel,
          registerItem
        }}
      >
        <Sheet open={mobileOpen} onOpenChange={handleSetOpen}>
          {children}
        </Sheet>
      </MobileSelectContext.Provider>
    );
  }

  return (
    <SelectPrimitive.Root
      data-slot="select"
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      open={controlledOpen}
      onOpenChange={onOpenChange}
      {...rootProps}
    >
      {children}
    </SelectPrimitive.Root>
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
  const { placeholder, children, ...valueProps } = props;
  const mobileContext = useMobileSelect();

  if (mobileContext) {
    const displayValue = mobileContext.selectedLabel || children || placeholder;

    return (
      <TruncateText
        data-slot="select-value"
        className="text-start"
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
      className="text-start"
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
  const { className, size = 'default', children, ...triggerProps } = props;
  const mobileContext = useMobileSelect();
  const direction = useDirection();

  if (mobileContext) {
    const { ref: _ref, ...triggerPropsWithoutRef } = triggerProps;

    return (
      <button
        type="button"
        data-slot="select-trigger"
        data-size={size}
        dir={direction}
        className={cn(
          'h-10 flex items-center justify-between px-3 gap-x-3 rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-200 bg-background-base border-border-default overflow-hidden',
          className
        )}
        onClick={() => mobileContext.setOpen(true)}
        {...triggerPropsWithoutRef}
      >
        {typeof children === 'string' ? (
          <TruncateText className="flex-1 min-w-0 text-start">
            {children}
          </TruncateText>
        ) : (
          <span className="flex-1 min-w-0 text-start truncate">{children}</span>
        )}
        <CaretDownIcon
          className="size-4 opacity-50 shrink-0"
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
      className={cn(
        'h-10 flex items-center justify-between px-3 gap-x-3 rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-200 bg-background-base border-border-default overflow-hidden',
        className
      )}
      {...triggerProps}
    >
      {typeof children === 'string' ? (
        <TruncateText className="flex-1 min-w-0 text-start">
          {children}
        </TruncateText>
      ) : (
        <span className="flex-1 min-w-0 text-start truncate">{children}</span>
      )}
      <SelectPrimitive.Icon asChild>
        <CaretDownIcon
          className="size-4 opacity-50 shrink-0"
          weight="regular"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent(
  props: React.ComponentProps<typeof SelectPrimitive.Content> & {
    title?: string;
  }
) {
  const {
    className,
    children,
    position = 'popper',
    align = 'center',
    title,
    ...contentProps
  } = props;
  const { t } = useTranslation();
  const mobileContext = useMobileSelect();
  const direction = useDirection();
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = React.useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

  if (mobileContext) {
    return (
      <SheetContent
        data-slot="select-content-mobile"
        side="bottom"
        className="max-h-[70dvh] overflow-hidden flex flex-col p-0"
        showCloseButton={false}
      >
        <div className="flex items-center justify-between px-4 py-2 border-b border-border shrink-0">
          <h3 className="text-base font-semibold text-text-primary">
            {title || t('common.select')}
          </h3>
          <SheetClose asChild>
            <button
              type="button"
              className="flex items-center justify-center cursor-pointer size-8 rounded-lg hover:bg-background-subtle transition-colors"
            >
              <XIcon className="size-5 text-text-secondary" weight="bold" />
            </button>
          </SheetClose>
        </div>
        <div className="flex-1 p-2 overflow-y-auto">{children}</div>
      </SheetContent>
    );
  }

  return (
    <SelectHighlightContext.Provider value={contextValue}>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="select-content"
          dir={direction}
          className={cn(
            'bg-background-base text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--radix-select-content-available-height) min-w-32 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border shadow-md',
            position === 'popper' &&
              'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
            className
          )}
          position={position}
          align={align}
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
              {highlightRect && (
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
        className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)}
        {...labelPropsWithoutRef}
      />
    );
  }

  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)}
      {...labelProps}
    />
  );
}

function SelectItem(props: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const {
    className,
    children,
    value,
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
        className={cn(
          'relative w-full cursor-pointer flex items-center gap-3 rounded-lg px-3 py-3 text-base outline-hidden select-none transition-colors',
          isSelected
            ? 'bg-secondary text-secondary-foreground'
            : 'hover:bg-background-subtle',
          className
        )}
        onClick={() => mobileContext.onValueChange?.(value, labelText)}
      >
        <span className="flex-1 text-start">{children}</span>
        {isSelected && <CheckIcon className="size-5 shrink-0" weight="bold" />}
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      ref={itemRef}
      data-slot="select-item"
      value={value}
      className={cn(
        "relative z-10 cursor-pointer focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex w-full items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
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
        className={cn(
          'bg-border pointer-events-none -mx-1 my-1 h-px',
          className
        )}
        {...separatorPropsWithoutRef}
      />
    );
  }

  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('bg-border pointer-events-none -mx-1 my-1 h-px', className)}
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
